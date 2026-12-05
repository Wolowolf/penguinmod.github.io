// Block palette width: the palette (a Blockly VerticalFlyout drawn over the code area by the
// Auto-hiding block palette addon) glides to the width of the widest block, label or button
// at least partly in view, between FLOOR and the "max" setting.
// The flyout's getWidth() is the one source of the width: the toolbox width (lib/blocks.js),
// the code area's left edge (hide-flyout) and the palette's own layout all read it.
export default async function ({ addon }) {
  const Blockly = await addon.tab.traps.getBlockly();
  const proto = Blockly.VerticalFlyout.prototype;

  const FLOOR = 64; // room for the palette's lock button (15 + 32 + 15 px)
  const SPEEDS = { "1x": 500, "2x": 1000, "3x": 1500 }; // px per second; anything else = instant

  let flyout = null; // the main palette, once seen
  let target = 0;
  let raf = 0;
  let lastTime = 0;

  // a whole number of screen pixels, so the palette's edge is never drawn half a pixel wide
  const crisp = (w) => {
    const r = window.devicePixelRatio || 1;
    return Math.round(w * r) / r;
  };

  // widest item in view, in screen px, with the same space on its right as on its left
  function measure(f) {
    const ws = f.workspace_;
    const s = ws.scale;
    const offsetY = ws.scrollY + f.SCROLLBAR_PADDING; // screen y of the workspace's 0
    const bottom = f.height_;
    let right = 0;
    const consider = (x, y, w, h) => {
      const top = y * s + offsetY;
      if (top < bottom && top + h * s > 0 && x + w > right) right = x + w;
    };
    for (const block of ws.getTopBlocks(false)) {
      const xy = block.getRelativeToSurfaceXY();
      const hw = block.getHeightWidth();
      consider(xy.x, xy.y, hw.width, hw.height);
    }
    for (const button of f.buttons_) {
      consider(button.position_.x, button.position_.y, button.width, button.height || 0);
    }
    if (!right) return f.width_ || f.DEFAULT_WIDTH; // empty palette: keep the width
    const max = Math.max(FLOOR, addon.settings.get("max"));
    return crisp(Math.min(max, Math.max(FLOOR, (right + f.MARGIN) * s)));
  }

  // draw the palette at width w: only what depends on the width (no full position(), which
  // measures the whole code area)
  function apply(f, w) {
    f.pmWidth = w;
    f.width_ = w;
    if (f.height_) f.setBackgroundPath_(w, f.height_);
    f.svgGroup_.setAttribute("width", w);
    f.clipRect_.setAttribute("width", Math.max(0, w - f.SCROLLBAR_PADDING) + "px");
    // hide-flyout's closed position and lock button follow this width
    f.svgGroup_.style.setProperty("--sa-flyout-width", w + "px");
    if (f.scrollbar_ && f.scrollbar_.outerSvg_) f.scrollbar_.outerSvg_.style.setProperty("--sa-flyout-width", w + "px");
  }

  // once the width has settled: the drop area and the (hidden) scroll bar
  function settle(f) {
    if (f.scrollbar_) {
      f.scrollbar_.setOrigin(f.parentToolbox_ ? f.parentToolbox_.getWidth() - f.width_ : 0, 0);
      f.scrollbar_.resize();
    }
    const ws = Blockly.getMainWorkspace();
    if (ws) ws.recordCachedAreas();
  }

  function step(time) {
    raf = 0;
    const f = flyout;
    const current = f && (f.pmWidth || f.DEFAULT_WIDTH);
    if (!f || !f.isVisible() || current === target) {
      lastTime = 0;
      return;
    }
    const speed = SPEEDS[addon.settings.get("speed")];
    if (speed && !lastTime) {
      // first frame of a glide: only note the time, the next frames move
      lastTime = time;
      raf = requestAnimationFrame(step);
      return;
    }
    let next = target;
    if (speed) {
      const move = (speed * Math.min(time - lastTime, 50)) / 1000;
      next = Math.abs(target - current) <= move ? target : current + Math.sign(target - current) * move;
      next = next === target ? target : crisp(next);
    }
    lastTime = time;
    apply(f, next);
    if (next === target) {
      lastTime = 0;
      settle(f);
    } else {
      raf = requestAnimationFrame(step);
    }
  }

  // measure once per frame at most, whatever asked for it (scroll, refresh, settings)
  let measureQueued = false;
  function update(f) {
    if (f.RTL || f !== flyout || measureQueued) return;
    measureQueued = true;
    requestAnimationFrame((time) => {
      measureQueued = false;
      if (!f.isVisible()) return;
      target = measure(f);
      if (!raf) {
        if (!SPEEDS[addon.settings.get("speed")]) step(time);
        else raf = requestAnimationFrame(step);
      }
    });
  }

  // the main palette is the main workspace's flyout (not the flyouts of other workspaces)
  const isMain = (f) => {
    if (f === flyout) return true;
    const ws = Blockly.getMainWorkspace();
    if (!ws || f.RTL || ws.getFlyout() !== f) return false;
    flyout = f;
    target = f.pmWidth || f.DEFAULT_WIDTH;
    // scrolling calls the palette workspace's setMetrics, bound to the flyout when it was made
    const fws = f.workspace_;
    const oldSetMetrics = fws.setMetrics;
    fws.setMetrics = function (...args) {
      const result = oldSetMetrics.apply(this, args);
      update(f);
      return result;
    };
    return true;
  };

  const oldGetWidth = proto.getWidth;
  proto.getWidth = function () {
    return this.pmWidth || oldGetWidth.call(this);
  };
  const oldShow = proto.show;
  proto.show = function (...args) {
    const result = oldShow.apply(this, args);
    if (isMain(this)) update(this);
    return result;
  };
  const oldPosition = proto.position;
  proto.position = function (...args) {
    const result = oldPosition.apply(this, args);
    if (this === flyout && this.pmWidth) apply(this, this.pmWidth); // keeps the variable set
    return result;
  };

  addon.settings.addEventListener("change", () => {
    if (flyout) update(flyout);
  });
  const ws = Blockly.getMainWorkspace();
  if (ws && ws.getFlyout() && isMain(ws.getFlyout())) update(flyout);
}
