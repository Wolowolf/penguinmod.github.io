// Desktop fork (section 463): a sprite sheet cut into costumes in the costume editor, and animations made of them
// (the Animation extension). Cut by a grid (columns and rows), or by an atlas file next to the image: Sparrow /
// Starling XML (<SubTexture>, also plain <frame> elements, as the removed Spritesheeter read them) or TexturePacker /
// Aseprite JSON (frames as an object or a list; trimmed and rotated frames; Aseprite's frame durations and tags).
// Without tags, an atlas's frames are grouped into animations by their names without the end number
// ("walk_01", "walk_02" -> "walk"), as Spritesheeter's "animation groups" did.
import {pngCostume} from './file-uploader.js';
import {addCostumesAndAnimations, timingFromDelays} from './pm-animation-import.js';

const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|bmp)$/i;

const int = (value, fallback = 0) => {
    const n = parseInt(value, 10);
    return Number.isFinite(n) ? n : fallback;
};

/**
 * A frame: where it is in the sheet (x, y, w, h: its size as shown; rotated: stored turned clockwise, so h x w in the
 * sheet), where it goes in its costume (offsetX, offsetY) and the costume's size (width, height).
 * @param {object} part - the frame's fields
 * @returns {object} the frame
 */
const frame = ({name, x, y, w, h, rotated = false, offsetX = 0, offsetY = 0, width = 0, height = 0, duration = 0}) => ({
    name, x, y, w, h, rotated, offsetX, offsetY,
    width: width > 0 ? width : w,
    height: height > 0 ? height : h,
    duration
});

/**
 * @param {number} imageWidth - the sheet's width
 * @param {number} imageHeight - the sheet's height
 * @param {number} columns - cells across
 * @param {number} rows - cells down
 * @returns {Array.<object>} the cells, row by row (a part left over at the right or bottom is not used)
 */
export const gridFrames = (imageWidth, imageHeight, columns, rows) => {
    const w = Math.floor(imageWidth / columns);
    const h = Math.floor(imageHeight / rows);
    const frames = [];
    if (w < 1 || h < 1) return frames;
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            frames.push(frame({name: String(frames.length + 1), x: column * w, y: row * h, w, h}));
        }
    }
    return frames;
};

/**
 * @param {number} width - the sheet's width
 * @param {number} height - the sheet's height
 * @returns {{columns: number, rows: number}} a guess: a strip of square frames, else one frame
 */
export const guessGrid = (width, height) => {
    if (width > height && width % height === 0) return {columns: width / height, rows: 1};
    if (height > width && height % width === 0) return {columns: 1, rows: height / width};
    return {columns: 1, rows: 1};
};

const parseXml = text => {
    const doc = new DOMParser().parseFromString(text, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('not XML');
    let elements = Array.from(doc.getElementsByTagName('SubTexture'));
    if (!elements.length) elements = Array.from(doc.getElementsByTagName('frame'));
    return {
        frames: elements.map((element, i) => {
            const get = attribute => element.getAttribute(attribute);
            return frame({
                name: get('name') || `frame_${i}`,
                x: int(get('x')), y: int(get('y')), w: int(get('width')), h: int(get('height')),
                rotated: get('rotated') === 'true',
                offsetX: -int(get('frameX')), offsetY: -int(get('frameY')),
                width: int(get('frameWidth')), height: int(get('frameHeight'))
            });
        }),
        tags: []
    };
};

const parseJson = text => {
    const json = JSON.parse(text);
    const list = Array.isArray(json.frames) ? json.frames :
        Object.keys(json.frames || {}).map(name => Object.assign({filename: name}, json.frames[name]));
    const frames = list.map((item, i) => {
        const rect = item.frame || {};
        const source = item.spriteSourceSize || {};
        const size = item.sourceSize || {};
        return frame({
            name: String(item.filename || `frame_${i}`),
            x: int(rect.x), y: int(rect.y), w: int(rect.w), h: int(rect.h),
            rotated: item.rotated === true,
            offsetX: item.trimmed ? int(source.x) : 0, offsetY: item.trimmed ? int(source.y) : 0,
            width: item.trimmed ? int(size.w) : 0, height: item.trimmed ? int(size.h) : 0,
            duration: Number(item.duration) > 0 ? Number(item.duration) : 0
        });
    });
    const tags = ((json.meta && json.meta.frameTags) || [])
        .filter(tag => tag && typeof tag.name === 'string')
        .map(tag => ({name: tag.name, from: int(tag.from), to: int(tag.to), direction: String(tag.direction || '')}));
    return {frames, tags};
};

/**
 * @param {string} text - an atlas file
 * @returns {{frames: Array.<object>, tags: Array.<object>}} its frames (with a size) and Aseprite tags
 */
export const parseAtlas = text => {
    const trimmed = text.trim();
    const atlas = trimmed.startsWith('<') ? parseXml(trimmed) : parseJson(trimmed);
    atlas.frames = atlas.frames.filter(item => item.w > 0 && item.h > 0);
    atlas.frames.forEach(item => {
        item.name = item.name.replace(IMAGE_EXTENSION, '');
    });
    if (!atlas.frames.length) throw new Error('no frames');
    return atlas;
};

/** A frame's name without its end number: its animation when an atlas has no tags. */
const groupName = name => name.replace(/[\s_\-.]*\d+$/, '') || name;

/**
 * @param {Array.<object>} frames - the frames, in costume order
 * @param {Array.<number>} indices - those of one animation
 * @param {number} fps - its speed when the frames have no durations
 * @returns {{fps: number, lengths: Array.<number>}} its speed and frame lengths
 */
const timingOf = (frames, indices, fps) => {
    if (indices.every(index => frames[index].duration > 0)) {
        return timingFromDelays(indices.map(index => frames[index].duration));
    }
    return {fps, lengths: indices.map(() => 1)};
};

/**
 * @param {object} atlas - from parseAtlas
 * @param {number} fps - speed of animations whose frames have no durations
 * @param {string} mode - their mode
 * @returns {Array.<object>} the animations (frames by number in atlas.frames, with lengths)
 */
export const atlasAnimations = (atlas, fps, mode) => {
    const frames = atlas.frames;
    const make = (name, indices, animationMode) => {
        const timing = timingOf(frames, indices, fps);
        return {name, fps: timing.fps, mode: animationMode, frames: indices.map((index, i) => [index, timing.lengths[i]])};
    };
    if (atlas.tags.length) {
        return atlas.tags.map(tag => {
            const from = Math.max(0, Math.min(tag.from, tag.to));
            const to = Math.min(frames.length - 1, Math.max(tag.from, tag.to));
            const indices = [];
            for (let i = from; i <= to; i++) indices.push(i);
            if (tag.direction.includes('reverse')) indices.reverse();
            return make(tag.name, indices, tag.direction.startsWith('pingpong') ? 'ping-pong' : mode);
        }).filter(animation => animation.frames.length);
    }
    const groups = new Map();
    frames.forEach((item, index) => {
        const name = groupName(item.name);
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(index);
    });
    return Array.from(groups, ([name, indices]) => make(name, indices, mode));
};

/**
 * @param {HTMLImageElement} image - the sheet
 * @param {object} item - a frame
 * @returns {HTMLCanvasElement} the frame as its own picture
 */
export const cutFrame = (image, item) => {
    const canvas = document.createElement('canvas');
    canvas.width = item.width;
    canvas.height = item.height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (item.rotated) {
        // stored turned a quarter clockwise: h x w in the sheet, turned back here
        ctx.translate(item.offsetX, item.offsetY + item.h);
        ctx.rotate(-Math.PI / 2);
        ctx.drawImage(image, item.x, item.y, item.h, item.w, 0, 0, item.h, item.w);
    } else {
        ctx.drawImage(image, item.x, item.y, item.w, item.h, item.offsetX, item.offsetY, item.w, item.h);
    }
    return canvas;
};

/**
 * @param {HTMLCanvasElement} canvas - a cut frame
 * @returns {boolean} nothing in it is visible
 */
export const isEmpty = canvas => {
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 3; i < data.length; i += 4) {
        if (data[i] !== 0) return false;
    }
    return true;
};

/**
 * Adds the frames to a sprite (or the stage) as costumes, in order, then the animations.
 * @param {VM} vm - the VM
 * @param {string} targetId - the target
 * @param {Array.<{name: string, canvas: HTMLCanvasElement}>} pictures - the cut frames
 * @param {Array.<object>} animations - frames by number in pictures
 * @returns {Promise} resolves when all is added
 */
export const importFrames = async (vm, targetId, pictures, animations) => {
    const costumes = [];
    for (const picture of pictures) {
        const costume = await pngCostume(vm, picture.canvas.toDataURL('image/png'));
        costume.name = picture.name;
        costumes.push(costume);
    }
    await addCostumesAndAnimations(vm, targetId, costumes, animations);
};
