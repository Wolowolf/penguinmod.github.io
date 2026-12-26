/**
 * Desktop fork (sections 514, 516, 518, 519, 520, 521, 522, 523): where a dragged block will land.
 * - a reporter goes into the free input the cursor covers; on any other part of a reporter that sits in an input it
 *   replaces that reporter. On the rest of a block's line the closest input counts that the dragged reporter covers
 *   (or its margin); only then the margins of the lines above and below. Everywhere else, also beside a script, the
 *   free input closest to the cursor counts that the dragged reporter covers any part of. A marked one stays marked a
 *   little further out.
 * - a command goes into the gap nearest to its own top edge, wherever it is held: with that edge on the
 *   upper half of a block above it, on the lower half below it. Every bar of a C block is split the same way:
 *   upper half = the gap above the bar, lower half = the gap below it. The cursor picks the script (left and right),
 *   the command's own corner when the cursor is beside every script. A hat goes by the cursor alone.
 * - an end block (nothing fits below it) dropped on another end block replaces it, and so does a hat dropped on a hat
 *   that has blocks below it.
 * Nothing in the scripts moves while aiming: an input or a block that will be replaced gets an outline, a gap gets a
 * bar, and a C block that will wrap the blocks below gets the bar around them. Where nothing fits, nothing is marked
 * and nothing connects.
 *
 * Positions come from the connections' own numbers (block units), so no layout is read from the page for each block.
 * Each step of the search runs only when the one before it found nothing, and only on scripts near the cursor.
 */
// screen pixels past a border before the target changes, so a shaking hand does not switch it, and at most this
// share of a row, or far out it covers most of a target
const STICKY = [2, 0.1];
// around an input or a reporter in one: screen pixels, and at most this share of a row (far out rows are small)
const MARGIN_X = [12, 1];
const MARGIN_Y = [6, 0.5];
const HOLD = [8, 0.5]; // how much further out it stays marked

/**
 * @param {ScratchBlocks} B - the scratch-blocks library
 */
export default function (B) {
    const INPUT = B.INPUT_VALUE;
    const MOUTH = B.NEXT_STATEMENT;

    // ---- where things are, in block units ----
    const positionOf = block => {
        const c = block.outputConnection || block.previousConnection || block.nextConnection;
        return c ? {x: c.x_ - c.offsetInBlock_.x, y: c.y_ - c.offsetInBlock_.y} : block.getRelativeToSurfaceXY();
    };
    const bottomOf = block => (block.nextConnection ? block.nextConnection.y_ : positionOf(block).y + block.height);
    const inside = (p, box) => p.x >= box.x && p.x < box.x + box.width && p.y >= box.y && p.y < box.y + box.height;
    const boxOfBlock = block => ({...positionOf(block), width: block.width, height: block.height});
    const boxOfInput = input => {
        const c = input.connection;
        const block = c.targetBlock();
        if (block) return boxOfBlock(block);
        const height = B.BlockSvg.INPUT_SHAPE_HEIGHT;
        return {x: c.x_, y: c.y_ - (height / 2), width: input.renderWidth, height};
    };
    const grow = (box, dx, dy) =>
        ({x: box.x - dx, y: box.y - dy, width: box.width + (2 * dx), height: box.height + (2 * dy)});
    const outsideX = (p, box) => Math.max(box.x - p.x, p.x - box.x - box.width, 0);
    const outsideY = (p, box) => Math.max(box.y - p.y, p.y - box.y - box.height, 0);
    const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width &&
        a.y < b.y + b.height && b.y < a.y + a.height;
    const shown = input => input.isVisible() && input.connection && !input.connection.hidden_;
    const valuesOf = block => block.inputList.filter(i => i.type === INPUT && shown(i));
    // a mouth holding a shadow is the label of a "define" block
    const mouthsOf = block => block.inputList.filter(i => i.type === MOUTH && shown(i) &&
        !(i.connection.targetConnection && i.connection.targetBlock().isShadow()));
    const mouthBottom = input => input.connection.y_ + input.renderHeight;
    const realBlockIn = input => {
        const block = input.connection.targetConnection && input.connection.targetBlock();
        return block && !block.isShadow() ? block : null;
    };
    // compacted blocks one after another are drawn as one block (pm-collapse.js)
    const lastDrawnWith = block => {
        for (let n = block.getNextBlock(); n && n.pmAbsorbed_; n = n.getNextBlock()) block = n;
        return block;
    };

    // ---- reporters: the block whose own area is under the cursor, then its input ----
    const blockAt = (block, p) => {
        for (let last; block; block = last.getNextBlock()) {
            last = lastDrawnWith(block);
            if (p.y >= bottomOf(last)) continue;
            const box = boxOfBlock(block);
            if (p.y < box.y || p.x < box.x || p.x >= box.x + box.width) return null;
            for (const mouth of mouthsOf(block)) {
                if (p.y < mouth.connection.y_ || p.y >= mouthBottom(mouth)) continue;
                if (p.x < mouth.connection.x_ - B.BlockSvg.NOTCH_WIDTH) return block; // the C's arm
                return realBlockIn(mouth) && blockAt(realBlockIn(mouth), p);
            }
            for (const input of valuesOf(block)) {
                const reporter = realBlockIn(input);
                if (reporter && inside(p, boxOfBlock(reporter))) return blockAt(reporter, p) || reporter;
            }
            return block;
        }
        return null;
    };
    const pluggedInto = block => (block.outputConnection && block.outputConnection.targetConnection) || null;
    // what the cursor is on: a free input (closest: null when it does not fit) or a reporter that will be replaced
    const coveredIn = (block, p, fits) => {
        for (const input of valuesOf(block)) {
            if (realBlockIn(input)) continue;
            const box = boxOfInput(input);
            if (inside(p, box)) return {closest: fits(input.connection) ? input.connection : null, box, direct: true};
        }
        const own = pluggedInto(block);
        return own && fits(own) ? {closest: own, box: boxOfBlock(block), direct: true} : null;
    };
    // the closest input (free or filled) whose margin the cursor is in; inside a reporter only if it cannot be replaced
    const nearestIn = (block, p, margin, fits, best) => {
        for (let last; block; block = last.getNextBlock()) {
            last = lastDrawnWith(block);
            if (p.y >= bottomOf(last) + margin.y) continue;
            if (p.y < positionOf(block).y - margin.y) break;
            for (const input of valuesOf(block)) {
                const box = boxOfInput(input);
                if (!inside(p, grow(box, margin.x, margin.y))) continue;
                const distance = Math.hypot(outsideX(p, box), outsideY(p, box));
                if (best && distance >= best.distance) continue;
                const reporter = realBlockIn(input);
                if (fits(input.connection)) best = {closest: input.connection, box, distance};
                else if (reporter) best = nearestIn(reporter, p, margin, fits, best);
            }
            for (const mouth of mouthsOf(block)) {
                if (!realBlockIn(mouth) || p.y < mouth.connection.y_ - margin.y ||
                    p.y >= mouthBottom(mouth) + margin.y) continue;
                best = nearestIn(realBlockIn(mouth), p, margin, fits, best);
            }
        }
        return best;
    };
    // the cursor is on the rest of the line: the closest input there that the dragged reporter covers
    const coveredOnLine = (block, p, margin, fits, dragged) => {
        let best = null;
        // from a reporter that cannot be replaced outwards to its command
        for (; block && !best; block = pluggedInto(block) && block.getParent()) {
            for (const input of valuesOf(block)) {
                const box = boxOfInput(input);
                const distance = outsideX(p, box);
                if (outsideY(p, box) > box.height / 2 || (best && distance >= best.distance) ||
                    !overlap(dragged, grow(box, margin.x, margin.y)) || !fits(input.connection)) continue;
                best = {closest: input.connection, box, distance, line: block};
            }
        }
        return best;
    };

    // the cursor points at nothing: the free input closest to it that the dragged reporter covers any part of
    const coveredFree = (block, p, fits, dragged, best) => {
        for (let last; block; block = last.getNextBlock()) {
            last = lastDrawnWith(block);
            if (dragged.y >= bottomOf(last)) continue;
            if (dragged.y + dragged.height <= positionOf(block).y) break;
            for (const input of valuesOf(block)) {
                const box = boxOfInput(input);
                if (!overlap(dragged, box)) continue;
                if (realBlockIn(input)) {
                    best = coveredFree(realBlockIn(input), p, fits, dragged, best);
                    continue;
                }
                const distance = Math.hypot(outsideX(p, box), outsideY(p, box));
                if ((best && distance >= best.distance) || !fits(input.connection)) continue;
                best = {closest: input.connection, box, distance, covers: true};
            }
            for (const mouth of mouthsOf(block)) {
                if (realBlockIn(mouth)) best = coveredFree(realBlockIn(mouth), p, fits, dragged, best);
            }
        }
        return best;
    };

    // ---- commands: a gap is the connection above it and the one below it (either can be missing) ----
    const startOf = mouth => ({
        upper: mouth.connection,
        lower: realBlockIn(mouth) ? realBlockIn(mouth).previousConnection : null
    });
    const endOf = mouth => (realBlockIn(mouth) ?
        {upper: realBlockIn(mouth).lastConnectionInStack(), lower: null} : startOf(mouth));
    let gapInStack = null;
    // a C-shaped reporter inside a block: only its mouths take commands
    const gapInReporter = (block, p) => {
        for (const input of valuesOf(block)) {
            const reporter = realBlockIn(input);
            if (!reporter || !inside(p, boxOfBlock(reporter))) continue;
            const mouth = mouthsOf(reporter).find(m => p.y >= m.connection.y_ && p.y < mouthBottom(m));
            if (!mouth) return gapInReporter(reporter, p);
            return realBlockIn(mouth) ? gapInStack(realBlockIn(mouth), mouth.connection, p) : startOf(mouth);
        }
        return null;
    };
    gapInStack = (block, upper, p) => {
        let last = lastDrawnWith(block);
        while (last.getNextBlock() && p.y >= bottomOf(last)) {
            upper = last.nextConnection;
            block = last.getNextBlock();
            last = lastDrawnWith(block);
        }
        const inReporter = gapInReporter(block, p);
        if (inReporter) return inReporter;
        const next = last.getNextBlock();
        // every bar of the block, from the top one to the one under its last mouth
        let gapAbove = {upper, lower: block.previousConnection};
        let barTop = positionOf(block).y;
        for (const mouth of mouthsOf(block)) {
            const top = mouth.connection.y_;
            if (p.y < top) return p.y < (barTop + top) / 2 ? gapAbove : startOf(mouth);
            if (p.y < mouthBottom(mouth)) {
                return realBlockIn(mouth) ? gapInStack(realBlockIn(mouth), mouth.connection, p) : startOf(mouth);
            }
            gapAbove = endOf(mouth);
            barTop = mouthBottom(mouth);
        }
        return p.y < (barTop + bottomOf(last)) / 2 ? gapAbove :
            {
                upper: last.nextConnection,
                lower: next ? next.previousConnection : null,
                end: last.nextConnection ? null : last // the end block above this gap
            };
    };

    // the part of the page a script covers; `last` (drawn on top) wins where two overlap
    const topMost = list => list.reduce((a, b) => (a && (a.getSvgRoot().compareDocumentPosition(b.getSvgRoot()) &
        Node.DOCUMENT_POSITION_PRECEDING) ? a : b), null);

    class DropTarget {
        constructor (block) {
            B.selected = block;
            this.block_ = block;
            this.workspace_ = block.workspace;
            this.target_ = null; // {local, closest, wraps, replaces}
            this.wouldDelete_ = false;
            this.mark_ = null;
            this.at_ = null; // the cursor's place (block units) at the last search
            this.fits_ = connection => block.outputConnection.isConnectionAllowed(connection, Infinity);
        }

        dispose () {
            this.hide_();
            this.target_ = this.block_ = this.workspace_ = null;
        }

        wouldDeleteBlock () {
            return this.wouldDelete_;
        }

        wouldConnectBlock () {
            return !!this.target_;
        }

        /**
         * The cursor moved.
         * @param {Event} e - the mouse or touch event
         * @param {goog.math.Coordinate} delta - how far the block was dragged, in block units
         * @param {?number} deleteArea - the delete area under the cursor, if any
         */
        update (e, delta, deleteArea) {
            const block = this.block_;
            this.wouldDelete_ = !!deleteArea && !block.getParent() && block.isDeletable();
            let target = null;
            if (!deleteArea && this.workspace_.isInsideBlocksArea(e)) {
                const p = this.cursor_(e);
                // the same place again, e.g. when the button is released: what is marked stays
                if (this.at_ && this.at_.x === p.x && this.at_.y === p.y) {
                    this.placeMark_();
                    return;
                }
                this.at_ = p;
                target = block.outputConnection ? this.findInput_(p, delta) : this.findCommand_(p, delta);
            } else {
                this.at_ = null;
            }
            if (this.same_(target, this.target_)) {
                this.placeMark_();
                return;
            }
            this.hide_();
            this.target_ = target;
            this.show_();
        }

        /** Drop: connect to what is marked. */
        applyConnections () {
            if (!this.target_) return;
            const {local, closest, replaces} = this.target_;
            const block = this.block_;
            const oldHat = replaces && !replaces.previousConnection ? replaces : null;
            this.hide_();
            // on top of a script: the script stays where it is, the dropped block goes to it
            if (local.isSuperior() && (oldHat || !closest.targetConnection)) {
                block.moveBy(closest.x_ - local.x_, closest.y_ - local.y_);
            }
            local.connect(closest);
            if (oldHat) {
                // loose, a bit to the right above the script
                const {MIN_BLOCK_Y} = B.BlockSvg;
                const from = positionOf(oldHat);
                const to = positionOf(block);
                oldHat.moveBy(to.x - from.x + (2 * MIN_BLOCK_Y), to.y - from.y - oldHat.height - (2 * MIN_BLOCK_Y));
            }
            if (!block.rendered) return;
            B.BlockAnimations.connectionUiEffect((local.isSuperior() ? closest : local).getSourceBlock());
            const root = block.getRootBlock();
            root.bringToFront();
            root.moveBy(0, 0);
        }

        same_ (a, b) {
            return a === b || !!(a && b && a.local === b.local && a.closest === b.closest);
        }

        cursor_ (e) {
            const ws = this.workspace_;
            const p = B.utils.mouseToSvg(e, ws.getParentSvg(), ws.getInverseScreenCTM());
            const origin = B.utils.getRelativeXY(ws.getCanvas());
            return {x: (p.x - origin.x) / ws.scale, y: (p.y - origin.y) / ws.scale};
        }

        // a distance in block units: screen pixels, but at most a share of a row
        reach_ ([pixels, share]) {
            return Math.min(pixels / this.workspace_.scale, share * B.BlockSvg.MIN_BLOCK_Y);
        }

        // ---- the search ----
        // the scripts around a point; a script's size is only asked for when its corner allows it
        near_ (p, dx, dy, area = {...p, width: 0, height: 0}) {
            const list = [];
            for (const top of this.workspace_.getTopBlocks(false)) {
                if (top === this.block_ || !top.rendered) continue;
                const {x, y} = positionOf(top);
                if (area.x + area.width < x - dx || area.y + area.height < y - dy) continue;
                const {width, height} = top.getHeightWidth();
                if (area.x < x + width + dx && area.y < y + height + dy) list.push({top, x, y, width, height});
            }
            return list;
        }

        findInput_ (p, delta) {
            const now = this.target_;
            const next = this.searchInput_(p, delta);
            if (now && !(next && next.closest === now.closest) && this.holds_(now, next, p, delta)) return now;
            return next && next.closest ? {...next, local: this.block_.outputConnection} : null;
        }

        // where the dragged block is drawn
        dragged_ (delta) {
            const {x, y} = positionOf(this.block_);
            return {...boxOfBlock(this.block_), x: x + delta.x, y: y + delta.y};
        }

        searchInput_ (p, delta) {
            const found = this.pointedInput_(p, delta);
            if (found) return found;
            const dragged = this.dragged_(delta);
            return this.near_(p, 0, 0, dragged)
                .reduce((best, s) => coveredFree(s.top, p, this.fits_, dragged, best), null);
        }

        pointedInput_ (p, delta) {
            const margin = {x: this.reach_(MARGIN_X), y: this.reach_(MARGIN_Y)};
            const scripts = this.near_(p, margin.x, margin.y);
            const under = topMost(scripts.filter(s => inside(p, s))
                .map(s => blockAt(s.top, p))
                .filter(Boolean));
            const covered = under && (coveredIn(under, p, this.fits_) ||
                coveredOnLine(under, p, margin, this.fits_, this.dragged_(delta)));
            if (covered) return covered;
            const root = under && under.getRootBlock();
            let best = null;
            for (const s of scripts) {
                if (!root || s.top === root) best = nearestIn(s.top, p, margin, this.fits_, best);
            }
            return best;
        }

        // does the marked input stay marked although the search found something else (or nothing)?
        holds_ (now, next, p, delta) {
            const d = this.reach_(STICKY);
            if (now.covers && (!next || next.covers)) {
                return overlap(this.dragged_(delta), grow(now.box, d, d)) &&
                    (!next || Math.hypot(outsideX(p, now.box), outsideY(p, now.box)) < next.distance + d);
            }
            const block = now.closest.getSourceBlock();
            if (next && next.direct) {
                // on a free input of the reporter that would be replaced
                const inner = now.closest.targetBlock();
                if (next.closest && inner && next.closest.getSourceBlock() === inner) {
                    return !inside(p, grow(next.box, -d, -d));
                }
                return inside(p, grow(now.box, d, d));
            }
            if (next && next.line) {
                // the cursor's own line goes before the margin of another one
                return next.line === block ? outsideX(p, now.box) < next.distance + d :
                    inside(p, grow(now.box, d, d));
            }
            // an input inside a replaceable reporter has no margin
            const own = pluggedInto(block);
            const bare = own && this.fits_(own);
            const x = bare ? 0 : this.reach_(MARGIN_X);
            const y = bare ? 0 : this.reach_(MARGIN_Y);
            if (next) {
                return Math.hypot(outsideX(p, now.box), outsideY(p, now.box)) < next.distance + d &&
                    inside(p, grow(now.box, x + d, y + d));
            }
            const hold = this.reach_(HOLD);
            return inside(p, grow(now.box, x + hold, y + hold));
        }

        // a command: looked up at the cursor, but at the height of its own top edge
        findCommand_ (cursor, delta) {
            const corner = this.block_.previousConnection;
            const p = {x: cursor.x, y: corner ? corner.y_ + delta.y : cursor.y};
            const now = this.target_;
            const next = this.findGap_(p, delta);
            if (!now || this.same_(next, now)) return next;
            const d = this.reach_(STICKY);
            return [[d, 0], [-d, 0], [0, d], [0, -d]].some(([x, y]) =>
                this.same_(this.findGap_({x: p.x + x, y: p.y + y}, delta), now)) ? now : next;
        }

        findGap_ (p, delta) {
            const block = this.block_;
            const {MIN_BLOCK_Y, NOTCH_WIDTH} = B.BlockSvg;
            const last = block.lastConnectionInStack();
            const at = point => {
                const scripts = this.near_(point, NOTCH_WIDTH, MIN_BLOCK_Y);
                for (const s of scripts) {
                    s.bottom = s.top.outputConnection ? s.y + s.height : bottomOf(this.lastOf_(s.top));
                }
                const on = scripts.filter(s => point.y >= s.y && point.y < s.bottom);
                if (on.length) {
                    const top = topMost(on.map(s => s.top));
                    return {gap: this.gapIn_(top, point)};
                }
                // just above or below a script
                let near = null;
                let distance = MIN_BLOCK_Y;
                for (const s of scripts) {
                    if (s.top.outputConnection) continue;
                    const d = Math.max(s.y - point.y, point.y - s.bottom);
                    if (d < distance) {
                        near = s.top;
                        distance = d;
                    }
                }
                return near && {gap: this.gapIn_(near, point)};
            };
            let found = at(p);
            const corner = block.previousConnection;
            if (!found && corner) {
                found = at({x: corner.x_ + delta.x, y: p.y});
            }
            if (!found && last) {
                // the dragged stack's lower end meets the top of a script
                const end = {x: last.x_ + delta.x, y: last.y_ + delta.y};
                const s = this.near_(end, NOTCH_WIDTH, MIN_BLOCK_Y / 2)
                    .find(o => o.top.previousConnection && Math.abs(end.y - o.y) < MIN_BLOCK_Y / 2);
                if (s) found = {gap: {upper: null, lower: s.top.previousConnection}};
            }
            return found && found.gap && this.fit_(found.gap);
        }

        lastOf_ (block) {
            while (block.getNextBlock()) block = block.getNextBlock();
            return block;
        }

        gapIn_ (top, p) {
            if (top.outputConnection) {
                const mouth = mouthsOf(top).find(m => p.y >= m.connection.y_ && p.y < mouthBottom(m));
                if (!mouth) return gapInReporter(top, p);
                return realBlockIn(mouth) ? gapInStack(realBlockIn(mouth), mouth.connection, p) : startOf(mouth);
            }
            // a hat only fits on top: anywhere on the first block means there
            if (!this.block_.previousConnection && p.y < bottomOf(lastDrawnWith(top))) {
                if (top.previousConnection) return {upper: null, lower: top.previousConnection};
                const next = top.getNextBlock();
                return next && {upper: null, lower: next.previousConnection, hat: top};
            }
            return gapInStack(top, null, p);
        }

        // how the dragged stack fits into a gap, or null
        fit_ ({upper, lower, end, hat}) {
            const block = this.block_;
            const above = block.previousConnection;
            const last = block.lastConnectionInStack();
            // for a stack that ends with an end block, the lower half of an end block means the same as the upper half
            if (end && !last && end.previousConnection) {
                lower = end.previousConnection;
                upper = lower.targetConnection;
            }
            // a hat on a hat: the blocks below the old one go to the end of the dragged stack
            if (hat) return last && last.checkType_(lower) ? {local: last, closest: lower, replaces: hat} : null;
            const mouth = mouthsOf(block)[0];
            const allowed = (local, closest, wraps) =>
                (local.isConnectionAllowed(closest, Infinity) ? {local, closest, wraps} : null);
            if (!lower) return above && upper ? allowed(above, upper) : null;
            // an empty C block takes the blocks below the gap into its mouth
            if (mouth && !mouth.connection.targetConnection && (above || !upper)) {
                const wrapping = allowed(mouth.connection, lower, true);
                if (wrapping) return wrapping;
            }
            if (!last) {
                const old = lower.getSourceBlock();
                if (!above || !upper || upper.hidden_ || old.nextConnection) return null;
                const replacing = allowed(above, upper);
                return replacing && {...replacing, replaces: old};
            }
            if (!last.checkType_(lower)) return null;
            if (upper) return above ? allowed(above, upper) : null;
            return allowed(last, lower);
        }

        // ---- what is marked: one line over everything (the dragged block would hide it), drawn in screen pixels ----
        show_ () {
            if (!this.target_) return;
            this.mark_ = B.utils.createSvgElement('svg', {class: 'pmDropMark'}, this.workspace_.getInjectionDiv());
            // the accent between two thin lines of its ink, so it shows on a block of any colour
            this.lines_ = ['pmDropMarkEdge', 'pmDropMarkLine'].map(name =>
                B.utils.createSvgElement('path', {class: name}, this.mark_));
            this.placeMark_();
        }

        hide_ () {
            if (this.mark_) this.mark_.remove();
            this.mark_ = this.lines_ = this.view_ = null;
        }

        placeMark_ () {
            if (!this.mark_) return;
            const {local, closest, wraps, replaces} = this.target_;
            const ws = this.workspace_;
            const {NOTCH_WIDTH, NOTCH_HEIGHT} = B.BlockSvg;
            const ratio = window.devicePixelRatio || 1;
            const origin = B.utils.getRelativeXY(ws.getCanvas());
            // measured again only when the code area moved, zoomed or changed its size
            const view = [origin.x, origin.y, ws.scale, ratio, window.innerWidth, window.innerHeight].join();
            if (this.view_ === view) return;
            this.view_ = view;
            const area = ws.getParentSvg().getBoundingClientRect();
            const palette = ws.deleteAreaToolbox_;
            // not over the palette
            const left = palette ? Math.max(0, palette.left + palette.width - area.left) : 0;
            this.mark_.style.left = `${left}px`;
            this.mark_.style.width = `${Math.max(0, area.width - left)}px`;
            const own = this.mark_.getBoundingClientRect();
            // whole screen pixels, measured from the window
            const snap = position => Math.round(position * ratio) / ratio;
            const x = units => snap(area.left + origin.x + (units * ws.scale)) - own.left;
            const y = units => snap(area.top + origin.y + (units * ws.scale)) - own.top;
            let d;
            let transform = '';
            let sloped = false;
            if (replaces) {
                // a plain box around the old block and everything in it; on a hat with the hat's own top
                const box = boxOfBlock(replaces);
                let top = box.y;
                let peak = '';
                if (!replaces.previousConnection) {
                    const drawn = replaces.svgPath_.getBBox();
                    box.width = Math.max(box.width, drawn.width);
                    sloped = /^m 0, ?0 l/.test(replaces.svgPath_.getAttribute('d'));
                    if (sloped) peak = `L ${x(box.x + (drawn.width / 2))} ${y(box.y + drawn.y)} `;
                    else top += drawn.y;
                }
                const right = x(box.x + box.width);
                const bottom = y(bottomOf(replaces));
                d = `M ${x(box.x)} ${y(top)} ${peak}L ${right} ${y(top)} V ${bottom} H ${x(box.x)} Z`;
            } else if (local.type === B.OUTPUT_VALUE) {
                const inner = closest.targetBlock();
                const input = inner ? null : closest.getSourceBlock().getInputWithConnection(closest);
                const box = inner ? positionOf(inner) : boxOfInput(input);
                d = (inner ? inner.svgPath_ : input.outlinePath).getAttribute('d');
                transform = `translate(${x(box.x)},${y(box.y)}) scale(${ws.scale})`;
            } else {
                const block = closest.getSourceBlock();
                const from = x(closest.x_ - NOTCH_WIDTH);
                const to = x(positionOf(block).x + block.width);
                d = `M ${to} ${y(closest.y_)} H ${from}`;
                if (wraps) d += ` V ${y(bottomOf(this.lastOf_(block)))} H ${to}`;
            }
            // an even number of screen pixels, half of them on each side
            const line = 2 * Math.max(1, Math.round(Math.min(NOTCH_HEIGHT * ws.scale, 6) * ratio / 2));
            const edge = line + (2 * Math.max(1, Math.round(ratio)));
            [edge, line].forEach((width, i) => {
                const path = this.lines_[i];
                path.setAttribute('d', d);
                path.setAttribute('transform', transform);
                // bar and box are only straight lines
                path.setAttribute('shape-rendering', transform || sloped ? 'auto' : 'crispEdges');
                path.style.strokeWidth = `${width / ratio}px`;
            });
        }
    }

    B.DropTarget = DropTarget;
}
