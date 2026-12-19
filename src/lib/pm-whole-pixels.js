/**
 * Desktop fork (section 475): every straight block edge lies on a whole screen pixel, so blocks can be drawn smoothly
 * without seams between them: smoothing changes nothing at a whole pixel, and a join's slanted parts are covered by the
 * block above reaching a little under the next one (the notch shapes in the block-shape-text addon).
 *
 * The unit is BlockSvg.NOTCH_HEIGHT (4 at the default padding): row heights, block widths and script positions are
 * multiples of it, and the zoom only takes values where the unit is a whole number of screen pixels. Far out
 * (CRISP_LEVEL and below) nothing is smoothed, so there are no seams at any zoom and it changes freely.
 */
const EPSILON = 1e-6;

/**
 * @param {ScratchBlocks} B - the scratch-blocks library
 */
export default function (B) {
    if (B.BlockSvg.prototype.pmWholePixels_) return;
    B.BlockSvg.prototype.pmWholePixels_ = true;

    const unit = () => B.BlockSvg.NOTCH_HEIGHT;
    const up = B.BlockSvg.pmWhole; // rounds up to the unit (scratch-blocks, also used for block widths)
    const nearest = n => Math.round(n / unit()) * unit();
    const pixel = n => Math.round(n * devicePixelRatio) / devicePixelRatio;

    // ---- sizes: only blocks that stack; a reporter's edges never meet another block's ----
    const compute = B.BlockSvg.prototype.pmRenderCompute_;
    B.BlockSvg.prototype.pmRenderCompute_ = function (iconWidth) {
        const rows = compute.call(this, iconWidth);
        if (this.outputConnection) return rows;
        rows.rightEdge = up(rows.rightEdge);
        for (const row of rows) {
            const height = up(row.height);
            rows.bottomEdge += height - row.height;
            row.height = height;
        }
        return rows;
    };

    // ---- positions ----
    const moveBy = B.BlockSvg.prototype.moveBy;
    B.BlockSvg.prototype.moveBy = function (dx, dy) {
        if (this.parentBlock_) return;
        if (this.isInFlyout) return moveBy.call(this, dx, dy);
        const at = this.getRelativeToSurfaceXY();
        return moveBy.call(this, nearest(at.x + dx) - at.x, nearest(at.y + dy) - at.y);
    };
    // a dropped script: the same rounding for its blocks and its connections
    const Dragger = B.BlockDragger.prototype;
    const toUnits = Dragger.pixelsToWorkspaceUnits_;
    Dragger.pixelsToWorkspaceUnits_ = function (pixels) {
        const delta = toUnits.call(this, pixels);
        if (this.pmDropping_) {
            delta.x = nearest(this.startXY_.x + delta.x) - this.startXY_.x;
            delta.y = nearest(this.startXY_.y + delta.y) - this.startXY_.y;
        }
        return delta;
    };
    const endBlockDrag = Dragger.endBlockDrag;
    Dragger.endBlockDrag = function (...args) {
        this.pmDropping_ = true;
        try {
            return endBlockDrag.apply(this, args);
        } finally {
            this.pmDropping_ = false;
        }
    };

    // ---- scrolling and dragging move by whole screen pixels (Blockly rounded the drag layers to CSS pixels) ----
    const translate = B.WorkspaceSvg.prototype.translate;
    B.WorkspaceSvg.prototype.translate = function (x, y) {
        return translate.call(this, pixel(x), pixel(y));
    };
    B.WorkspaceDragSurfaceSvg.prototype.translateSurface = function (x, y) {
        this.SVG_.style.display = 'block';
        B.utils.setCssTransform(this.SVG_, `translate3d(${pixel(x)}px, ${pixel(y)}px, 0px)`);
    };
    const BlockSurface = B.BlockDragSurfaceSvg.prototype;
    BlockSurface.translateAndScaleGroup = function (x, y, scale) {
        this.scale_ = scale;
        this.dragGroup_.setAttribute('transform', `translate(${pixel(x)},${pixel(y)}) scale(${scale})`);
    };
    BlockSurface.translateSurfaceInternal_ = function () {
        this.SVG_.style.display = 'block';
        B.utils.setCssTransform(this.SVG_,
            `translate(${pixel(this.surfaceXY_.x)}px, ${pixel(this.surfaceXY_.y)}px)`);
    };

    // ---- zoom levels: the unit is 1, 2, 3, … screen pixels ----
    const levelOf = scale => scale * unit() * devicePixelRatio;
    const scaleOf = level => level / (unit() * devicePixelRatio);
    const crispLevel = () => B.BlockSvg.CRISP_LEVEL || 1;
    const snapLevel = level => (level < crispLevel() ? level : Math.round(level));
    const clampLevel = (workspace, level) => {
        const {minScale, maxScale} = workspace.options.zoomOptions;
        const low = snapLevel(levelOf(minScale || 0.01));
        const high = maxScale ? Math.max(low, Math.floor(levelOf(maxScale) + EPSILON)) : Infinity;
        return Math.min(high, Math.max(low, level));
    };
    // the levels already keep to the limits; Blockly's own check would move the lowest one off its whole pixels
    const withoutLimits = (workspace, action) => {
        const zoom = workspace.options.zoomOptions;
        const {minScale, maxScale} = zoom;
        zoom.minScale = 0;
        zoom.maxScale = Infinity;
        try {
            action();
        } finally {
            zoom.minScale = minScale;
            zoom.maxScale = maxScale;
        }
    };
    const setScale = B.WorkspaceSvg.prototype.setScale;
    B.WorkspaceSvg.prototype.setScale = function (scale) {
        const level = snapLevel(clampLevel(this, levelOf(scale)));
        withoutLimits(this, () => setScale.call(this, scaleOf(level)));
        // far out, slants are too small to blend: everything in the code area is drawn without smoothing
        const rendering = level <= crispLevel() + EPSILON ? 'crispEdges' : 'auto';
        if (this.pmRendering_ !== rendering) {
            this.pmRendering_ = rendering;
            this.svgBlockCanvas_.setAttribute('shape-rendering', rendering);
            if (this.blockDragSurface_) this.blockDragSurface_.dragGroup_.setAttribute('shape-rendering', rendering);
        }
    };
    const zoom = B.WorkspaceSvg.prototype.zoom;
    B.WorkspaceSvg.prototype.zoom = function (x, y, amount) {
        const speed = this.options.zoomOptions.scaleSpeed;
        const level = levelOf(this.scale);
        // small steps (touchpad) add up until the next level is reached
        if (this.pmZoomScale_ !== this.scale) this.pmZoomLevel_ = level;
        const wanted = clampLevel(this, this.pmZoomLevel_ * Math.pow(speed, amount));
        let next = snapLevel(wanted);
        // a whole step (button, key, wheel notch) always changes the zoom
        if (Math.abs(amount) >= 1 && Math.abs(next - level) < EPSILON) {
            next = snapLevel(clampLevel(this, Math.round(level) + Math.sign(amount)));
        }
        this.pmZoomLevel_ = Math.abs(next - wanted) <= 0.5 ? wanted : next;
        if (Math.abs(next - level) > EPSILON) {
            withoutLimits(this, () => zoom.call(this, x, y, Math.log(next / level) / Math.log(speed)));
        }
        this.pmZoomScale_ = this.scale;
    };

    // the code area and its palette, on a zoom level from the start
    const nearestScale = scale => scaleOf(Math.max(1, Math.round(levelOf(scale))));
    const parseZoomOptions = B.Options.parseZoomOptions_;
    B.Options.parseZoomOptions_ = function (options) {
        const zoomOptions = parseZoomOptions.call(this, options);
        zoomOptions.startScale = nearestScale(zoomOptions.startScale);
        return zoomOptions;
    };
    // after the unit or the display scale changed
    B.WorkspaceSvg.prototype.pmFitZoom = function () {
        this.setScale(this.scale);
        const flyout = this.getFlyout();
        if (!flyout) return;
        flyout.getWorkspace().scale = nearestScale(flyout.getWorkspace().scale);
        flyout.position();
    };

    // another display scale (window moved to another screen): other zoom levels
    const watch = () => {
        matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => {
            const workspace = B.getMainWorkspace();
            if (workspace) workspace.pmFitZoom();
            watch();
        }, {once: true});
    };
    watch();
}
