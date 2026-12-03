// Desktop fork (section 360): what scripts do, shown on the sprite tiles under the stage and on the bar left of each
// script in the code area. Running is green, waiting (wait, wait until, broadcast and wait, ask and wait, ...) yellow,
// an error red. A tile shows running and waiting at once (its border and a ring of the same width just inside it); a
// script's bar shows one state, the error first, then running, then waiting. Every state stays at least MIN_MS once it
// is shown, so a script that runs for a moment is still seen; an error shows at once and stays until the sprite's
// scripts change, the green flag or the stop sign. The engine sends the states (Runtime._updateGlows, SCRIPT_GLOW_ON
// {wait}; Runtime._pmUpdateActivity, PM_SPRITE_ACTIVITY {id: bits 1 running, 2 waiting}) only when they change.
// Section 361: the tile's speaker lights while the sprite plays a sound (PM_SPRITE_SOUND id, on; muted sounds count,
// held MIN_MS like the rest) and shows whether the sprite is muted (Runtime.pmSpriteSound).
// Section 362: the number of clones a sprite has now, in the middle of its picture (hidden at 0). Green, yellow from
// CLONES_WARN, red from CLONES_HIGH: Scratch's 300 no longer limits anything here (the clone limit is off). Measured
// on the dev PC (docs/BENCH-BASELINE.md "Headroom"): 12,500 plain moving clones or 8,000 colliding bullets still hold
// 60 FPS, so red starts where even that PC drops below 60 FPS in the heavier case, yellow where a PC or phone about
// three times slower would (reasoned). The engine sends PM_CLONE_COUNT at most once per frame after a clone is made or
// deleted (Runtime.changeCloneCounter).

const MIN_MS = 200;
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
let editingId = null;
// tiles: original sprite id -> tile element
const tiles = new Map();
// sprite id -> {run: MinHold, wait: MinHold}
const spriteHolds = new Map();
// sprite id -> Set of top block ids whose script stopped on an error
const errors = new Map();
// script bars of the editing target: top block id -> MinHold, and its latest glow ('run', 'wait')
const bars = new Map();
const glows = new Map();
// true while the events of a code area load are still queued (Blockly fires them in a timeout)
let loading = false;

const setFlag = (elem, name, on) => {
    if (!elem) return;
    if (on) elem.setAttribute(name, '');
    else elem.removeAttribute(name);
};

const getSpriteHolds = id => {
    let holds = spriteHolds.get(id);
    if (!holds) {
        holds = {
            run: new MinHold(on => setFlag(tiles.get(id), 'data-pm-run', on), false),
            wait: new MinHold(on => setFlag(tiles.get(id), 'data-pm-wait', on), false),
            sound: new MinHold(on => setFlag(tiles.get(id), 'data-pm-sound', on), false)
        };
        spriteHolds.set(id, holds);
    }
    return holds;
};

const drawTile = id => {
    const elem = tiles.get(id);
    if (!elem) return;
    const holds = spriteHolds.get(id);
    setFlag(elem, 'data-pm-run', holds && holds.run.shown);
    setFlag(elem, 'data-pm-wait', holds && holds.wait.shown);
    setFlag(elem, 'data-pm-error', errors.has(id));
    setFlag(elem, 'data-pm-sound', holds && holds.sound.shown);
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
    const errorSet = errors.get(editingId);
    const state = (errorSet && errorSet.has(id)) ? 'error' : (glows.get(id) || null);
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

// the speaker on a sprite tile: mute or unmute that sprite and its clones
const toggleMute = id => {
    if (!vm) return;
    const sound = vm.runtime.pmSpriteSound;
    sound.setMuted(id, !sound.isMuted(id));
    drawTile(id);
};

const handleError = data => {
    if (!vm) return;
    // the sprite whose scripts hold that top block (clones share their original's blocks)
    const target = vm.runtime.targets.find(t => t.isOriginal && t.blocks.getBlock(data.id));
    if (!target) return;
    let set = errors.get(target.id);
    if (!set) errors.set(target.id, set = new Set());
    set.add(data.id);
    drawTile(target.id);
    if (target.id === editingId) updateBar(data.id);
};

const clearErrors = id => {
    const set = errors.get(id);
    if (!set) return;
    errors.delete(id);
    drawTile(id);
    if (id === editingId) set.forEach(updateBar);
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

const attach = (newVm, newWorkspace) => {
    detach();
    vm = newVm;
    workspace = newWorkspace;
    vm.runtime.on('PM_SPRITE_ACTIVITY', handleActivity);
    vm.runtime.on('BLOCK_STACK_ERROR', handleError);
    vm.runtime.on('PM_SPRITE_SOUND', handleSound);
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

// the code area now shows this target's scripts: forget the old bars, draw this target's errors
const workspaceLoaded = targetId => {
    bars.forEach(hold => hold.cancel());
    bars.clear();
    glows.clear();
    editingId = targetId;
    loading = true;
    setTimeout(() => {
        loading = false;
    }, 0);
    const set = errors.get(targetId);
    if (set) set.forEach(updateBar);
};

const registerTile = (id, elem) => {
    tiles.set(id, elem);
    drawTile(id);
};

const unregisterTile = (id, elem) => {
    if (tiles.get(id) === elem) tiles.delete(id);
};

export {
    attach,
    detach,
    setGlow,
    workspaceLoaded,
    registerTile,
    toggleMute,
    unregisterTile
};
