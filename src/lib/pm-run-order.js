// Desktop fork (section 468): the run order of scripts, shown on every hat block in the code area.
// The VM sorts the scripts of a sprite by (1) the hat's priority (lower first, default 0), (2) y, (3) x, (4) block
// id (scratch-vm engine/blocks.js getScripts). Each hat shows its place in that order (1, 2, 3 ...) as a plain
// number under the peak of its triangle, drawn on top of the block (no change of its size or layout). Clicking the
// number sets the hat's priority; it is saved in the project (xml attribute `pmpriority`, sb3 `priority`) and is one
// undo step. Colour: the number takes the block's text colour (the Ink purpose of the block's own colour context,
// class blocklyText); there are no lines.
const SVG_NS = 'http://www.w3.org/2000/svg';
const ELEMENT = 'pmpriority';
const TEXT_SIZE = 8; // block units
const TITLE = 'Run priority';
const MESSAGE = 'Priority of this script (a number, default 0). Scripts with a lower number start first; ' +
    'at the same number the higher one in the code area, then the one more to the left, starts first.';

const svg = (name, attrs, parent) => {
    const el = document.createElementNS(SVG_NS, name);
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(el);
    return el;
};

let patched = false;

export default function patchRunOrder (ScratchBlocks) {
    const B = ScratchBlocks;
    if (patched || B.BlockSvg.prototype.pmDrawBadge_) return;
    patched = true;

    // ---- saved state (pmPriority_), one undo step ----
    const setPriority = (block, priority) => {
        const old = block.pmPriority_ || 0;
        if (old === priority) return;
        block.pmPriority_ = priority || undefined;
        if (B.Events.isEnabled()) {
            B.Events.fire(new B.Events.BlockChange(block, ELEMENT, null, String(old), String(priority)));
        }
    };
    const originalRun = B.Events.Change.prototype.run;
    B.Events.Change.prototype.run = function (forward) {
        if (this.element !== ELEMENT) return originalRun.call(this, forward);
        const block = this.getEventWorkspace_().getBlockById(this.blockId);
        if (!block) return;
        // through setPriority: the VM hears it (undo itself records nothing while it runs)
        setPriority(block, Number(forward ? this.newValue : this.oldValue) || 0);
    };
    const originalBlockToDom = B.Xml.blockToDom;
    B.Xml.blockToDom = function (block, optNoId) {
        const dom = originalBlockToDom.call(this, block, optNoId);
        if (block.pmPriority_) dom.setAttribute(ELEMENT, String(block.pmPriority_));
        return dom;
    };
    const originalDomToBlock = B.Xml.domToBlockHeadless_;
    B.Xml.domToBlockHeadless_ = function (xml, workspace) {
        const block = originalDomToBlock.call(this, xml, workspace);
        const priority = xml.getAttribute && Number(xml.getAttribute(ELEMENT));
        if (priority) block.pmPriority_ = priority;
        return block;
    };

    // ---- the badge ----
    // Section 472, snap to grid (the Snap scripts to grid addon): the original rounds only the shift, so the script keeps the
    // fraction of where it was dropped and two scripts on the same grid cell differ by fractions, which then decide
    // the run order before x does. This one puts the script exactly on the cell.
    B.BlockSvg.prototype.snapToGrid = function () {
        if (!this.workspace || this.workspace.isDragging() || this.getParent() || this.isInFlyout) return;
        const grid = this.workspace.getGrid();
        if (!grid || !grid.shouldSnap()) return;
        const size = grid.getSpacing();
        const half = size / 2;
        const at = this.getRelativeToSurfaceXY();
        const x = Math.round((at.x - half) / size) * size + half;
        const y = Math.round((at.y - half) / size) * size + half;
        if (x !== at.x || y !== at.y) this.moveBy(x - at.x, y - at.y);
    };

    B.BlockSvg.prototype.pmSetOrder_ = function (order) {
        if (order === this.pmOrder_) return;
        this.pmOrder_ = order;
        if (this.rendered) this.pmDrawBadge_();
    };
    B.BlockSvg.prototype.pmDrawBadge_ = function () {
        const order = this.pmOrder_;
        // only the triangle hat of a script in the code area
        if (!order || !this.startHat_ || this.isInFlyout || this.type.indexOf('procedures_definition') === 0) {
            if (this.pmBadge_) this.pmBadge_.style.display = 'none';
            return;
        }
        const width = this.width;
        const key = `${order}|${width}`;
        if (this.pmBadge_ && this.pmBadgeKey_ === key) {
            this.pmBadge_.style.display = '';
            return;
        }
        if (!this.pmBadge_) {
            const text = svg('text', {
                'class': 'blocklyText',
                'text-anchor': 'middle',
                'pointer-events': 'all',
                'style': `font-size: ${TEXT_SIZE}px; font-weight: 600; cursor: pointer`
            }, this.svgGroup_);
            // a click sets the priority instead of starting the script or dragging the block
            text.addEventListener('mousedown', e => e.stopPropagation());
            text.addEventListener('touchstart', e => e.stopPropagation());
            text.addEventListener('click', e => {
                e.stopPropagation();
                if (this.workspace && !this.isInFlyout) this.pmAskPriority_();
            });
            this.pmBadge_ = text;
        }
        this.pmBadgeKey_ = key;
        // the hat is "l w/2,-w/18 l w/2,w/18": its peak is at (w/2, -w/18); the number sits under it
        const text = this.pmBadge_;
        text.textContent = String(order);
        text.setAttribute('x', width / 2);
        text.setAttribute('y', -width / 18 + 9);
        text.style.display = '';
        // after the block's own pieces, so it is on top
        this.svgGroup_.appendChild(text);
    };
    B.BlockSvg.prototype.pmAskPriority_ = function () {
        B.prompt(MESSAGE, String(this.pmPriority_ || 0), value => {
            if (value === null || value === undefined || !this.workspace) return;
            const text = String(value).trim();
            const number = text === '' ? 0 : Number(text);
            if (!Number.isFinite(number)) return;
            setPriority(this, Math.max(-1e9, Math.min(1e9, number)));
        }, TITLE, B.BROADCAST_MESSAGE_VARIABLE_TYPE);
    };
    const originalRender = B.BlockSvg.prototype.render;
    B.BlockSvg.prototype.render = function () {
        const result = originalRender.apply(this, arguments);
        if (this.pmOrder_ || this.pmBadge_) this.pmDrawBadge_();
        return result;
    };
}

// The numbers come from the VM's own order, so they always match how the scripts start. Refreshed once per frame
// after anything that can change the order (create, move, delete, priority) or load a sprite.
export const attachRunOrder = (ScratchBlocks, workspace, vm) => {
    const B = ScratchBlocks;
    let frame = 0;
    const refresh = () => {
        frame = 0;
        const target = vm.editingTarget;
        if (!target || !workspace.rendered) return;
        const container = target.blocks;
        const order = new Map();
        let count = 0;
        for (const id of container.getScripts()) {
            const block = container.getBlock(id);
            if (block && vm.runtime.getIsHat(block.opcode)) order.set(id, ++count);
        }
        for (const top of workspace.getTopBlocks(false)) {
            if (top.pmSetOrder_) top.pmSetOrder_(order.get(top.id));
        }
    };
    const schedule = () => {
        if (!frame) frame = requestAnimationFrame(refresh);
    };
    workspace.addChangeListener(e => {
        if (workspace.isClearing) return;
        if (e.type === B.Events.BLOCK_MOVE || e.type === B.Events.BLOCK_CREATE ||
            e.type === B.Events.BLOCK_DELETE || (e.type === B.Events.BLOCK_CHANGE && e.element === ELEMENT)) {
            schedule();
        }
    });
    vm.addListener('workspaceUpdate', schedule);
    return schedule;
};
