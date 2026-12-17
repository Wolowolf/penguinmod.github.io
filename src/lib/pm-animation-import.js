// Desktop fork (section 463): costumes imported as an animation of the Animation extension (VM
// src/extensions/pm_animation): a GIF's frames (file-uploader.js, costume and backdrop uploads) and a cut sprite
// sheet (pm-sprite-sheet.js). The animation is plain data here, as the extension saves it with the sprite:
// {name, fps, mode, frames: [[costume name, length in frames], ...]}.

export const ANIMATION_EXTENSION = 'pmAnimation';

/**
 * Speed and frame lengths from each frame's time on screen.
 * @param {Array.<number>} delays - milliseconds per frame (a GIF's 0 or 10 ms is shown as 100 ms by browsers)
 * @returns {{fps: number, lengths: Array.<number>}} the shortest frame is one frame long
 */
export const timingFromDelays = delays => {
    const shown = delays.map(delay => (delay > 10 ? delay : 100));
    const shortest = Math.min(...shown);
    return {
        fps: Math.round(100000 / shortest) / 100,
        lengths: shown.map(delay => Math.round(delay / shortest * 1000) / 1000)
    };
};

/**
 * @param {string} name - the animation's name
 * @param {Array.<string>} costumeNames - its frames' costumes
 * @param {Array.<number>} delays - milliseconds per frame
 * @returns {object} the animation as the extension saves it (a looping one)
 */
export const animationFromDelays = (name, costumeNames, delays) => {
    const {fps, lengths} = timingFromDelays(delays);
    return {name, fps, mode: 'loop', frames: costumeNames.map((costume, i) => [costume, lengths[i]])};
};

/**
 * @param {object} sprite - a sprite (target.sprite)
 * @param {string} name - a wanted name
 * @returns {string} the name, numbered when the sprite already has an animation of that name
 */
const unusedName = (sprite, name) => {
    const taken = sprite.pmAnimations || new Map();
    if (!taken.has(name)) return name;
    let i = 2;
    while (taken.has(`${name}${i}`)) i++;
    return `${name}${i}`;
};

/**
 * Adds costumes to a sprite (or the stage) one after the other, in this order, then animations of them.
 * @param {VM} vm - the VM
 * @param {string} targetId - the sprite's target
 * @param {Array.<object>} costumes - costumes ready to add (from costumeUpload / pngCostume)
 * @param {Array.<object>} [animations] - each {name, fps, mode, frames: [costume number in costumes, length]...}
 * @returns {Promise} resolves when all is added
 */
export const addCostumesAndAnimations = async (vm, targetId, costumes, animations = []) => {
    for (const costume of costumes) await vm.addCostume(costume.md5, costume, targetId);
    const wanted = animations.filter(animation => animation.frames.length);
    if (!wanted.length) return;
    if (!vm.extensionManager.isExtensionLoaded(ANIMATION_EXTENSION)) {
        await vm.extensionManager.loadExtensionURL(ANIMATION_EXTENSION);
    }
    const target = vm.runtime.getTargetById(targetId);
    const extension = vm.runtime[`ext_${ANIMATION_EXTENSION}`];
    if (!target || !extension) return;
    const sprite = target.sprite;
    for (const animation of wanted) {
        const frames = animation.frames.filter(([index]) => sprite.costumes.includes(costumes[index]));
        if (!frames.length) continue;
        extension.define(sprite, unusedName(sprite, animation.name), frames.map(([index]) => costumes[index]), {
            fps: animation.fps,
            mode: animation.mode,
            lengths: frames.map(([, length]) => length)
        });
    }
    vm.runtime.emitProjectChanged();
};

/**
 * Adds uploaded costumes; a GIF's frames (timing.delays) also become an animation named after the file.
 * @param {VM} vm - the VM
 * @param {string} targetId - the target
 * @param {Array.<object>} costumes - from costumeUpload
 * @param {?object} timing - costumeUpload's second argument
 * @param {string} name - the file's name
 * @returns {Promise} resolves when all is added
 */
export const addUploadedCostumes = (vm, targetId, costumes, timing, name) => {
    if (!timing || !timing.delays || costumes.length < 2) {
        // as before: all at once
        return Promise.all(costumes.map(costume => vm.addCostume(costume.md5, costume, targetId)));
    }
    const {fps, lengths} = timingFromDelays(timing.delays);
    return addCostumesAndAnimations(vm, targetId, costumes, [
        {name, fps, mode: 'loop', frames: costumes.map((costume, i) => [i, lengths[i]])}
    ]);
};
