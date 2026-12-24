// Desktop fork (section 360): what scripts do, shown on the sprite tiles under the stage and on the bar left of each
// script in the code area. Running is green, waiting (wait, wait until, broadcast and wait, ask and wait, ...) yellow,
// an error red. A tile lights one bar per state, so it shows all three at once; a
// script's bar shows one state, the error first, then running, then waiting. Every state stays at least MIN_MS once it
// is shown, so a script that runs for a moment is still seen; an error shows at once and stays until the sprite's
// scripts change, the green flag or the stop sign. The engine sends the states (Runtime._updateGlows, SCRIPT_GLOW_ON
// {wait}; Runtime._pmUpdateActivity, PM_SPRITE_ACTIVITY {id: bits 1 running, 2 waiting}) only when they change.
// Section 361: the tile's speaker lights while the sprite plays a sound (PM_SPRITE_SOUND id, on; muted sounds count,
// held MIN_MS like the rest) and shows whether the sprite is muted (Runtime.pmSpriteSound). Section 366: it is red for
// MIN_MS when a block stops one of the sprite's playing sounds (PM_SPRITE_SOUND_STOPPED id).
// Section 362: the number of clones a sprite has now, in the bottom right corner of its picture (hidden at 0). Green, yellow from
// CLONES_WARN, red from CLONES_HIGH: Scratch's 300 no longer limits anything here (the clone limit is off). Measured
// on the dev PC (docs/BENCH-BASELINE.md "Headroom"): 12,500 plain moving clones or 8,000 colliding bullets still hold
// 60 FPS, so red starts where even that PC drops below 60 FPS in the heavier case, yellow where a PC or phone about
// three times slower would (reasoned). The engine sends PM_CLONE_COUNT at most once per frame after a clone is made or
// deleted (Runtime.changeCloneCounter).
// Section 375: groups show several sprites at once (a folder's picture cells and its name bar): running, waiting, error,
// sound and stopped sound when any of them has it, muted when all are.
// Section 365: a new error moves the code area to its script (at once in the sprite being edited, else the next time
// that sprite's scripts are shown) and puts a red comment with the message on the block it came from (the engine's
// BLOCK_STACK_ERROR {block}; the script's hat when that block isn't in the sprite's scripts or already has a comment).
// The comment exists only in the code area (made with Blockly events off): never saved, never undone, gone with the
// error.

const MIN_MS = 200;
// the longest error message a comment shows, and the largest size of its comment (Blockly's default comment size)
const COMMENT_MAX = 500;
const COMMENT_SIZE = 200;
const CLONES_WARN = 2500;
const CLONES_HIGH = 8000;
const RUN = 1;
const WAIT = 2;
// bar state -> status colour (section 223: the -on-workspace variant has 3:1 on the code area)
const BAR_COLOURS = {run: 'var(--go-on-workspace)', wait: 'var(--pause-on-workspace)', error: 'var(--stop-on-workspace)'};

// A shown value stays at least MIN_MS; a later value waits for that unless it is urgent. Turning on is at once.
class MinHold {
    constructor (apply, off) {
        this.apply = apply;
        this.off = off;
        this.shown = off;
        this.wanted = off;
        this.since = 0;
        this.timer = null;
    }
    set (value, urgent) {
        this.wanted = value;
        if (value === this.shown) {
            // back before it was taken away: a new run, which gets its own MIN_MS
            if (this.timer) {
                this.cancel();
                this.since = performance.now();
            }
            return;
        }
        const left = this.since + MIN_MS - performance.now();
        if (urgent || this.shown === this.off || left <= 0) {
            this.show(value);
        } else if (!this.timer) {
            this.timer = setTimeout(() => {
                this.timer = null;
                this.show(this.wanted);
            }, left);
        }
    }
    show (value) {
        this.cancel();
        this.shown = value;
        this.since = performance.now();
        this.apply(value);
    }
    cancel () {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
    }
}

let vm = null;
let workspace = null;
let ScratchBlocks = null;
let editingId = null;
// tiles: original sprite id -> tile element
const tiles = new Map();
// sprite id -> {run: MinHold, wait: MinHold}
const spriteHolds = new Map();
// sprite id -> Map of top block id of a script that stopped on an error -> {block, text}
const errors = new Map();
// sprite id -> top block id of its newest error, to show when that sprite's scripts are shown
const pendingFocus = new Map();
// error comments in the code area: top block id -> the block holding the comment
const comments = new Map();
// script bars of the editing target: top block id -> MinHold, and its latest glow ('run', 'wait')
const bars = new Map();
const glows = new Map();
// true while the events of a code area load are still queued (Blockly fires them in a timeout)
let loading = false;

// section 375: groups: element -> sprite ids, and sprite id -> its groups
const groups = new Map();
const groupsOf = new Map();

const setFlag = (elem, name, on) => {
    if (!elem) return;
    if (on) elem.setAttribute(name, '');
    else elem.removeAttribute(name);
};

const getSpriteHolds = id => {
    let holds = spriteHolds.get(id);
    if (!holds) {
        holds = {
            run: new MinHold(on => drawFlag(id, 'data-pm-run', on), false),
            wait: new MinHold(on => drawFlag(id, 'data-pm-wait', on), false),
            sound: new MinHold(on => drawFlag(id, 'data-pm-sound', on), false)
        };
        spriteHolds.set(id, holds);
    }
    return holds;
};

const drawGroup = elem => {
    const ids = groups.get(elem);
    const sound = vm && vm.runtime.pmSpriteSound;
    let run = false;
    let wait = false;
    let playing = false;
    let error = false;
    let stopped = false;
    let muted = ids.length > 0;
    for (const id of ids) {
        const holds = spriteHolds.get(id);
        if (holds) {
            run = run || holds.run.shown;
            wait = wait || holds.wait.shown;
            playing = playing || holds.sound.shown;
        }
        error = error || errors.has(id);
        stopped = stopped || stopFlashes.has(id);
        muted = muted && !!sound && sound.isMuted(id);
    }
    setFlag(elem, 'data-pm-run', run);
    setFlag(elem, 'data-pm-wait', wait);
    setFlag(elem, 'data-pm-error', error);
    setFlag(elem, 'data-pm-sound', playing);
    setFlag(elem, 'data-pm-sound-stop', stopped);
    setFlag(elem, 'data-pm-muted', muted);
};

const drawGroupsOf = id => {
    const set = groupsOf.get(id);
    if (set) set.forEach(drawGroup);
};

// one flag of a sprite: on its tile and its groups
const drawFlag = (id, name, on) => {
    setFlag(tiles.get(id), name, on);
    drawGroupsOf(id);
};

const drawTile = id => {
    drawGroupsOf(id);
    const elem = tiles.get(id);
    if (!elem) return;
    const holds = spriteHolds.get(id);
    setFlag(elem, 'data-pm-run', holds && holds.run.shown);
    setFlag(elem, 'data-pm-wait', holds && holds.wait.shown);
    setFlag(elem, 'data-pm-error', errors.has(id));
    setFlag(elem, 'data-pm-sound', holds && holds.sound.shown);
    setFlag(elem, 'data-pm-sound-stop', stopFlashes.has(id));
    setFlag(elem, 'data-pm-muted', vm && vm.runtime.pmSpriteSound.isMuted(id));
    drawClones(id, elem);
};

const drawClones = (id, elem) => {
    const counter = elem.querySelector('[data-pm-clone-count]');
    if (!counter) return;
    const target = vm && vm.runtime.getTargetById(id);
    const count = (target && target.sprite) ? target.sprite.clones.length - 1 : 0;
    if (counter.pmCount === count) return;
    counter.pmCount = count;
    counter.textContent = count > 0 ? String(count) : '';
    counter.setAttribute('data-pm-clone-count', count >= CLONES_HIGH ? 'high' : (count >= CLONES_WARN ? 'warn' : 'ok'));
};

const handleCloneCount = () => {
    tiles.forEach((elem, id) => drawClones(id, elem));
};

const findBlock = id => {
    if (!workspace) return null;
    const block = workspace.getBlockById(id);
    if (block) return block;
    const flyout = workspace.getFlyout && workspace.getFlyout();
    return flyout ? flyout.getWorkspace().getBlockById(id) : null;
};

const drawBar = (id, state) => {
    const block = findBlock(id);
    if (!block || !block.setStackBar_) return;
    block.isGlowingStack_ = !!state;
    block.setStackBar_(state ? '#000' : null);
    if (state) block.stackBar_.style.fill = BAR_COLOURS[state];
};

const updateBar = id => {
    const scripts = errors.get(editingId);
    const state = (scripts && scripts.has(id)) ? 'error' : (glows.get(id) || null);
    let hold = bars.get(id);
    if (!hold) {
        if (!state) return;
        hold = new MinHold(value => drawBar(id, value), null);
        bars.set(id, hold);
    }
    hold.set(state, state === 'error');
};

const handleActivity = changes => {
    for (const id in changes) {
        const bits = changes[id];
        const holds = getSpriteHolds(id);
        holds.run.set(!!(bits & RUN));
        holds.wait.set(!!(bits & WAIT));
    }
};

const handleSound = (id, on) => {
    getSpriteHolds(id).sound.set(on);
};

// sprite id -> timer that ends its red speaker
const stopFlashes = new Map();

const handleSoundStopped = id => {
    clearTimeout(stopFlashes.get(id));
    stopFlashes.set(id, setTimeout(() => {
        stopFlashes.delete(id);
        drawFlag(id, 'data-pm-sound-stop', false);
    }, MIN_MS));
    drawFlag(id, 'data-pm-sound-stop', true);
};

// the speaker on a sprite tile or a folder (section 375): mutes these sprites and their clones while any of them is
// heard, else unmutes them all
const toggleMute = ids => {
    if (!vm) return;
    const sound = vm.runtime.pmSpriteSound;
    const mute = ids.some(id => !sound.isMuted(id));
    for (const id of ids) {
        sound.setMuted(id, mute);
        drawTile(id);
    }
};

// the code area is on screen (not another tab, not hidden by full screen)
const workspaceShown = () => workspace && workspace.isVisible() && workspace.getParentSvg().getClientRects().length > 0;

const errorText = (value, clone) => {
    let text = String(value);
    if (text.length > COMMENT_MAX) text = `${text.slice(0, COMMENT_MAX)}…`;
    if (!/^\w*(Error|Exception)\b/.test(text)) text = `Error: ${text}`;
    return clone ? `${text}\n(in a clone)` : text;
};

const isErrorComment = block => block && block.comment && block.comment.pmError;

const removeComment = topId => {
    const block = comments.get(topId);
    if (!block) return;
    comments.delete(topId);
    if (!block.workspace || !isErrorComment(block)) return;
    ScratchBlocks.Events.disable();
    try {
        block.setCommentText(null);
    } finally {
        ScratchBlocks.Events.enable();
    }
};

// the error's comment, on the block it came from, else on the script's hat; none when both have the user's comments
const drawComment = (topId, info) => {
    const top = workspace.getBlockById(topId);
    if (!top) return;
    let block = (info.block && workspace.getBlockById(info.block)) || top;
    if (block.comment && !isErrorComment(block)) block = top;
    const old = comments.get(topId);
    if (old && old !== block) removeComment(topId);
    if (block.comment && !isErrorComment(block)) return;
    ScratchBlocks.Events.disable();
    try {
        if (block.comment) {
            block.comment.text_ = info.text;
            if (block.comment.textarea_) block.comment.textarea_.value = info.text;
        } else {
            block.setCommentText(info.text);
        }
        // as tall as the message: the text field takes the height of its text (measured with the field at no height,
        // since a field never reports less than its own height; both in code area units)
        const field = block.comment && block.comment.textarea_;
        if (field) {
            const fieldHeight = field.clientHeight;
            const oldStyle = field.style.height;
            field.style.height = '0';
            const textHeight = field.scrollHeight;
            field.style.height = oldStyle;
            const height = block.comment.height_ - fieldHeight + textHeight;
            block.comment.setSize(COMMENT_SIZE, Math.min(COMMENT_SIZE, height));
        }
    } finally {
        ScratchBlocks.Events.enable();
    }
    const comment = block.comment;
    if (!comment) return;
    comment.pmError = true;
    if (comment.textarea_) comment.textarea_.readOnly = true;
    const group = comment.bubble_ && comment.bubble_.bubbleGroup_;
    if (group) group.classList.add('pmErrorComment');
    comments.set(topId, block);
};

// move the code area so a script and its error comment are in the middle, or, when they are taller than the view, the
// block the error came from and its comment, or without a comment the script's first block (code area units, like Blockly's centerOnBlock: blocks out of view have
// no screen rectangle)
const blockBox = (block, whole) => {
    const xy = block.getRelativeToSurfaceXY();
    const size = whole ? block.getHeightWidth() : {width: block.width, height: block.height};
    return {left: xy.x, top: xy.y, right: xy.x + size.width, bottom: xy.y + size.height};
};
const joinBox = (box, other) => ({
    left: Math.min(box.left, other.left),
    top: Math.min(box.top, other.top),
    right: Math.max(box.right, other.right),
    bottom: Math.max(box.bottom, other.bottom)
});
const focusScript = topId => {
    const top = workspace.getBlockById(topId);
    if (!top || workspace.isDragging()) return;
    const metrics = workspace.getMetrics();
    const scale = workspace.scale;
    const commentBlock = comments.get(topId);
    const bubble = isErrorComment(commentBlock) && commentBlock.comment.bubble_;
    let commentBox = null;
    if (bubble) {
        const xy = ScratchBlocks.utils.getRelativeXY(bubble.bubbleGroup_);
        const size = commentBlock.comment.getBubbleSize();
        commentBox = {left: xy.x, top: xy.y, right: xy.x + size.width, bottom: xy.y + size.height};
    }
    let box = blockBox(top, true);
    if (commentBox) box = joinBox(box, commentBox);
    if ((box.bottom - box.top) * scale > metrics.viewHeight) {
        box = blockBox(commentBlock || top, false);
        if (commentBox) box = joinBox(box, commentBox);
    }
    const x = (((box.left + box.right) / 2) * scale) - metrics.contentLeft - (metrics.viewWidth / 2);
    const y = (((box.top + box.bottom) / 2) * scale) - metrics.contentTop - (metrics.viewHeight / 2);
    ScratchBlocks.hideChaff();
    workspace.scrollbar.set(x, y);
};

const handleError = data => {
    if (!vm) return;
    // the sprite whose scripts hold that top block (clones share their original's blocks)
    const target = vm.runtime.targets.find(t => t.isOriginal && t.blocks.getBlock(data.id));
    if (!target) return;
    let scripts = errors.get(target.id);
    if (!scripts) errors.set(target.id, scripts = new Map());
    const old = scripts.get(data.id);
    const info = {
        block: target.blocks.getBlock(data.block) ? data.block : null,
        text: errorText(data.value, data.clone)
    };
    if (old && old.block === info.block && old.text === info.text) return;
    scripts.set(data.id, info);
    drawTile(target.id);
    if (target.id !== editingId) {
        if (!old) pendingFocus.set(target.id, data.id);
        return;
    }
    updateBar(data.id);
    drawComment(data.id, info);
    if (old) return;
    if (workspaceShown()) focusScript(data.id);
    else pendingFocus.set(target.id, data.id);
};

const clearErrors = id => {
    const scripts = errors.get(id);
    if (!scripts) return;
    errors.delete(id);
    pendingFocus.delete(id);
    drawTile(id);
    if (id !== editingId) return;
    scripts.forEach((info, topId) => {
        updateBar(topId);
        removeComment(topId);
    });
};

const clearAllErrors = () => {
    for (const id of [...errors.keys()]) clearErrors(id);
};

// Blockly events that change a script (not a click, a selection or a script dragged to another place)
const handleWorkspaceChange = event => {
    if (loading || !editingId || !errors.has(editingId)) return;
    const type = event.type;
    if (type === 'create' || type === 'delete' || type === 'change' ||
        (type === 'move' && (event.oldParentId !== event.newParentId || event.oldInputName !== event.newInputName))) {
        clearErrors(editingId);
    }
};

const attach = (newVm, newWorkspace, newScratchBlocks) => {
    detach();
    vm = newVm;
    workspace = newWorkspace;
    ScratchBlocks = newScratchBlocks;
    vm.runtime.on('PM_SPRITE_ACTIVITY', handleActivity);
    vm.runtime.on('BLOCK_STACK_ERROR', handleError);
    vm.runtime.on('PM_SPRITE_SOUND', handleSound);
    vm.runtime.on('PM_SPRITE_SOUND_STOPPED', handleSoundStopped);
    vm.runtime.on('PM_CLONE_COUNT', handleCloneCount);
    vm.runtime.on('PROJECT_START', clearAllErrors);
    vm.runtime.on('PROJECT_STOP_ALL', clearAllErrors);
    workspace.addChangeListener(handleWorkspaceChange);
};

const detach = () => {
    if (!vm) return;
    vm.runtime.off('PM_SPRITE_ACTIVITY', handleActivity);
    vm.runtime.off('BLOCK_STACK_ERROR', handleError);
    vm.runtime.off('PM_SPRITE_SOUND', handleSound);
    vm.runtime.off('PM_SPRITE_SOUND_STOPPED', handleSoundStopped);
    vm.runtime.off('PM_CLONE_COUNT', handleCloneCount);
    vm.runtime.off('PROJECT_START', clearAllErrors);
    vm.runtime.off('PROJECT_STOP_ALL', clearAllErrors);
    if (workspace) workspace.removeChangeListener(handleWorkspaceChange);
    vm = null;
    workspace = null;
};

// a script's glow from the engine: state 'run', 'wait' or null
const setGlow = (id, state) => {
    if (state) glows.set(id, state);
    else glows.delete(id);
    updateBar(id);
};

// the code area now shows this target's scripts: forget the old bars and comments, draw this target's errors
const workspaceLoaded = targetId => {
    bars.forEach(hold => hold.cancel());
    bars.clear();
    glows.clear();
    comments.clear();
    editingId = targetId;
    loading = true;
    setTimeout(() => {
        loading = false;
    }, 0);
    const scripts = errors.get(targetId);
    if (!scripts) return;
    scripts.forEach((info, topId) => {
        updateBar(topId);
        drawComment(topId, info);
    });
};

// after a load, once the code area has its scroll position back: move to the newest error not seen yet, or to the
// script showScript asked for
const workspaceReady = () => {
    const topId = pendingFocus.get(editingId);
    if (!topId || !workspaceShown()) return;
    pendingFocus.delete(editingId);
    focusScript(topId);
};

// section 502: show a script of any sprite: at once, or when the code area shows that sprite's scripts (the caller has
// opened the code tab)
const showScript = (anyVm, targetId, topId) => {
    if (targetId === editingId && workspaceShown()) {
        focusScript(topId);
        return;
    }
    pendingFocus.set(targetId, topId);
    if (!anyVm.editingTarget || anyVm.editingTarget.id !== targetId) anyVm.setEditingTarget(targetId);
};

const registerTile = (id, elem) => {
    tiles.set(id, elem);
    drawTile(id);
};

const unregisterTile = (id, elem) => {
    if (tiles.get(id) === elem) tiles.delete(id);
};

const unregisterGroup = elem => {
    const ids = groups.get(elem);
    if (!ids) return;
    groups.delete(elem);
    for (const id of ids) {
        const set = groupsOf.get(id);
        if (!set) continue;
        set.delete(elem);
        if (set.size === 0) groupsOf.delete(id);
    }
};

const registerGroup = (elem, ids) => {
    unregisterGroup(elem);
    groups.set(elem, ids);
    for (const id of ids) {
        let set = groupsOf.get(id);
        if (!set) groupsOf.set(id, set = new Set());
        set.add(elem);
    }
    drawGroup(elem);
};

export {
    attach,
    detach,
    setGlow,
    workspaceLoaded,
    workspaceReady,
    registerGroup,
    registerTile,
    showScript,
    toggleMute,
    unregisterGroup,
    unregisterTile
};
