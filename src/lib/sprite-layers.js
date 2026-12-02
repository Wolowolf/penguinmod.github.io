// Desktop fork (section 357): layer of each sprite among the original sprites
// (1 = back), shown and changed on the sprite tiles. Clones are left out, so a
// sprite's number only changes when an original sprite changes layer.

const sortedSprites = vm => {
    const renderer = vm.renderer;
    if (!renderer || !renderer._drawList) return [];
    const position = new Map();
    renderer._drawList.forEach((drawableID, index) => position.set(drawableID, index));
    return vm.runtime.targets
        .filter(t => !t.isStage && t.isOriginal && position.has(t.drawableID))
        .sort((a, b) => position.get(a.drawableID) - position.get(b.drawableID))
        .map(t => ({target: t, index: position.get(t.drawableID)}));
};

/**
 * @param {VirtualMachine} vm the VM
 * @returns {Map<string, number>} sprite id to its layer, 1 = back
 */
const getSpriteLayers = vm => {
    const layers = new Map();
    sortedSprites(vm).forEach(({target}, i) => layers.set(target.id, i + 1));
    return layers;
};

/**
 * Move a sprite just in front of (dir 1) or behind (dir -1) the next original sprite.
 * @param {VirtualMachine} vm the VM
 * @param {string} id the sprite's id
 * @param {number} dir 1 forward, -1 backward
 */
const moveSpriteLayer = (vm, id, dir) => {
    const sprites = sortedSprites(vm);
    const at = sprites.findIndex(s => s.target.id === id);
    const other = sprites[at + dir];
    if (at < 0 || !other) return;
    const self = sprites[at];
    if (dir > 0) self.target.goForwardLayers(other.index - self.index);
    else self.target.goBackwardLayers(self.index - other.index);
    vm.emitTargetsUpdate();
};

export {getSpriteLayers, moveSpriteLayer};
