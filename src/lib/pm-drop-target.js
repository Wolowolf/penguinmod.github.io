/**
 * Desktop fork (sections 514, 516): where a dragged block will land.
 * - a reporter goes into the free input under the cursor (the innermost one). Anywhere else on a reporter that sits in
 *   an input (its words, its two ends) it replaces that reporter. On a command's text it goes into the nearest input
 *   of that line that fits, a free one first. With the cursor on no script its own left end counts.
 * - a command goes into the gap nearest to its own top edge, wherever it is held: with that edge on the
 *   upper half of a block above it, on the lower half below it. Every bar of a C block is split the same way:
 *   upper half = the gap above the bar, lower half = the gap below it. The cursor picks the script (left and right),
 *   the command's own corner when the cursor is beside every script. A hat goes by the cursor alone.
 * Nothing in the scripts moves while aiming: a reporter's target gets an outline, a gap gets a bar, and a C block that
 * will wrap the blocks below gets the bar around them. Where nothing fits, nothing is marked and nothing connects.
 *
 * Positions come from the connections' own numbers (block units), so no layout is read from the page for each block.
 */
const STICKY = 2; // screen pixels past a border before the target changes, so a shaking hand does not switch it
const END = 12; // screen pixels at each end of a reporter that mean the reporter itself, also over its outer inputs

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
    // at most a third of the input, so the input itself stays easy to hit
    const onEnd = (block, input, p) => {
        const reach = END / block.workspace.scale;
        const whole = boxOfBlock(block);
        const box = boxOfInput(input);
        return p.x < Math.min(whole.x + reach, box.x + (box.width / 3)) ||
            p.x >= Math.max(whole.x + whole.width - reach, box.x + (box.width * 2 / 3));
    };
    const nearestInput = (inputs, p) => {
        let best = null;
        let distance = Infinity;
        for (const input of inputs) {
            const box = boxOfInput(input);
            const above = Math.max(box.y - p.y, p.y - box.y - box.height);
            const beside = Math.max(box.x - p.x, p.x - box.x - box.width);
            if (above > box.height / 2 || beside >= distance) continue;
            best = input.connection;
            distance = beside;
        }
        return best;
    };
    const inputFor = (output, block, p) => {
        const fits = connection => output.isConnectionAllowed(connection, Infinity);
        const free = valuesOf(block).filter(i => !realBlockIn(i));
        const pointed = free.find(i => inside(p, boxOfInput(i)));
        const own = block.outputConnection && block.outputConnection.targetConnection;
        if (own && fits(own) && !(pointed && fits(pointed.connection) && !onEnd(block, pointed, p))) return own;
        if (pointed) return fits(pointed.connection) ? pointed.connection : null;
        return nearestInput(free.filter(i => fits(i.connection)), p) ||
            nearestInput(valuesOf(block).filter(i => fits(i.connection)), p);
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
            {upper: last.nextConnection, lower: next ? next.previousConnection : null};
    };

    // the part of the page a script covers; `last` (drawn on top) wins where two overlap
    const topMost = list => list.reduce((a, b) => (a && (a.getSvgRoot().compareDocumentPosition(b.getSvgRoot()) &
        Node.DOCUMENT_POSITION_PRECEDING) ? a : b), null);

    class DropTarget {
        constructor (block) {
            B.selected = block;
            this.block_ = block;
            this.workspace_ = block.workspace;
            this.target_ = null; // {local, closest, wraps}
            this.wouldDelete_ = false;
            this.mark_ = null;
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
                const p = this.aim_(e, delta);
                const scripts = this.scripts_();
                target = this.find_(scripts, p, delta);
                const now = this.target_;
                if (now && !this.same_(target, now)) {
                    const d = STICKY / this.workspace_.scale;
                    const near = [[d, 0], [-d, 0], [0, d], [0, -d]].some(([x, y]) =>
                        this.same_(this.find_(scripts, {x: p.x + x, y: p.y + y}, delta), now));
                    if (near) target = now;
                }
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
            const {local, closest} = this.target_;
            const block = this.block_;
            this.hide_();
            // on top of a script: the script stays where it is, the dropped block goes to it
            if (local.isSuperior() && !closest.targetConnection) {
                block.moveBy(closest.x_ - local.x_, closest.y_ - local.y_);
            }
            local.connect(closest);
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

        // the point that is looked up: the cursor, for a command at the height of its top edge
        aim_ (e, delta) {
            const p = this.cursor_(e);
            const corner = this.block_.previousConnection;
            if (corner) p.y = corner.y_ + delta.y;
            return p;
        }

        // ---- the search ----
        scripts_ () {
            const {NOTCH_WIDTH} = B.BlockSvg;
            return this.workspace_.getTopBlocks(false)
                .filter(top => top !== this.block_ && top.rendered)
                .map(top => {
                    const s = {top, ...positionOf(top), ...top.getHeightWidth()};
                    s.bottom = top.outputConnection ? s.y + s.height : bottomOf(this.lastOf_(top));
                    s.left = s.x - NOTCH_WIDTH;
                    s.right = s.x + s.width + NOTCH_WIDTH;
                    return s;
                });
        }

        find_ (scripts, p, delta) {
            return this.block_.outputConnection ? this.findInput_(scripts, p, delta) : this.findGap_(scripts, p, delta);
        }

        findInput_ (scripts, p, delta) {
            const output = this.block_.outputConnection;
            const under = point => topMost(scripts.filter(s => inside(point, s))
                .map(s => blockAt(s.top, point))
                .filter(Boolean));
            const block = under(p);
            let closest = null;
            if (block) {
                closest = inputFor(output, block, p);
            } else {
                // just inside the reporter's left end
                const end = {x: output.x_ + delta.x + B.BlockSvg.NOTCH_HEIGHT, y: output.y_ + delta.y};
                const other = under(end);
                const input = other && valuesOf(other).find(i => !realBlockIn(i) && inside(end, boxOfInput(i)));
                if (input && output.isConnectionAllowed(input.connection, Infinity)) closest = input.connection;
            }
            return closest && {local: output, closest};
        }

        findGap_ (scripts, p, delta) {
            const block = this.block_;
            const {MIN_BLOCK_Y} = B.BlockSvg;
            const last = block.lastConnectionInStack();
            const at = point => {
                const beside = scripts.filter(s => point.x >= s.left && point.x < s.right);
                const on = beside.filter(s => point.y >= s.y && point.y < s.bottom);
                if (on.length) {
                    const top = topMost(on.map(s => s.top));
                    return {gap: this.gapIn_(top, point)};
                }
                // just above or below a script
                let near = null;
                let distance = MIN_BLOCK_Y;
                for (const s of beside) {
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
                const s = scripts.find(o => o.top.previousConnection && end.x >= o.left && end.x < o.right &&
                    Math.abs(end.y - o.y) < MIN_BLOCK_Y / 2);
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
                return {upper: null, lower: top.previousConnection};
            }
            return gapInStack(top, null, p);
        }

        // how the dragged stack fits into a gap, or null
        fit_ ({upper, lower}) {
            const block = this.block_;
            const above = block.previousConnection;
            const last = block.lastConnectionInStack();
            const mouth = mouthsOf(block)[0];
            const allowed = (local, closest, wraps) =>
                (local.isConnectionAllowed(closest, Infinity) ? {local, closest, wraps} : null);
            if (!lower) return above && upper ? allowed(above, upper) : null;
            // an empty C block takes the blocks below the gap into its mouth
            if (mouth && !mouth.connection.targetConnection && (above || !upper)) {
                const wrapping = allowed(mouth.connection, lower, true);
                if (wrapping) return wrapping;
            }
            if (!last || !last.checkType_(lower)) return null;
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
            this.mark_ = this.lines_ = null;
        }

        placeMark_ () {
            if (!this.mark_) return;
            const {local, closest, wraps} = this.target_;
            const ws = this.workspace_;
            const {NOTCH_WIDTH, NOTCH_HEIGHT} = B.BlockSvg;
            const ratio = window.devicePixelRatio || 1;
            const area = ws.getParentSvg().getBoundingClientRect();
            const origin = B.utils.getRelativeXY(ws.getCanvas());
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
            if (local.type === B.OUTPUT_VALUE) {
                const inner = closest.targetBlock();
                const block = closest.getSourceBlock();
                const input = block.getInputWithConnection(closest);
                const box = boxOfInput(input);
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
                path.setAttribute('shape-rendering', transform ? 'auto' : 'crispEdges'); // a bar is only straight lines
                path.style.strokeWidth = `${width / ratio}px`;
            });
        }
    }

    B.DropTarget = DropTarget;
}
