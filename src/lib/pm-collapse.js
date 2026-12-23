// Desktop fork (sections 446, 451): what a compacted (collapsed) block shows and the ways to compact code.
// A compacted block shows, in its own shape, the summary of itself and of everything inside it. Compacted blocks
// that follow each other in a stack are drawn as one block: the first one shows the summary of all of them (it is
// "the head"), the others take no room. That merged block keeps the top notch of the head and the bottom tab of
// the last one, so blocks still join above and under it. Compact Script / Compact In / Compact All compact each
// block of the stack(s) one by one, which merges them. Summary rules: black background, each block's words in its
// colour, typed values in white (the ink of the black background), C mouths as " ⟦…⟧" in the C block's colour
// (zebra stripes followed), reporters in ( ) round, [ ] square, ⟨ ⟩ boolean, blocks one after another separated by
// a space, wrapped at a width set by dragging the right edge (unset: about square, at most half the code area); a
// line breaks between blocks or before a field or menu (the width snaps to the widest part that cannot break).
// " ⟦" stays on the line of its block's words and of the first block inside; "⟧" on the line of the block before
// it. Short forms (section 466): words and menu items always in their symbols
// (Block wording, in words mode too: section 480), units right after their value
// (1s, 90°), "repeat 10" as "10×", "then" / "do" before a mouth, "when" of a hat and "color" beside its swatch left
// out, "and" as "&", "character" as "char", "number" as "#" (section 484), long typed texts cut with "…", identical blocks
// one after another shown once with "×n" underlined in their colour.
// Pictures stay pictures (their hidden word is kept for search only). Double-click, a click on the right edge,
// Ctrl+click or Alt+C unpack it again. Hovering a block's summary underlines it, lights its brackets
// and shows it as a tooltip. Saved per block as pmFold {width, label} (VM); the head's are used,
// the label in bold at the start of the first line.

import {makeIcon, symbolLabel, symbolOption, isEnglish, isFixedMenu, isOwnText} from '../addons/addons/block-wording/dictionary.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BACKGROUND = '#000000'; // fixed on purpose: the user's choice
const VALUE = '#ffffff'; // typed values and pictures: the ink of the black background
const DIM = '#9a9a9a'; // "?" and the edge of a colour swatch: 7:1 on black
const LINE_HEIGHT = 18; // block units
const MAX_TEXT = 20; // characters of a typed text or menu item shown before "…"
const UNIT = /^(s|ms|°|px|min|h)(\s|$)/; // a unit label written right after its value
const PICTURE_SIZE = 16; // a picture's height, like the block text
const HANDLE_WIDTH = 12; // the right edge strip that resizes (drag) or expands (click), block units
const DOUBLE_CLICK_MS = 300;
const BRACKETS = {round: ['(', ')'], square: ['[', ']'], hexagon: ['⟨', '⟩'], mouth: ['⟦', '⟧']};
// plain text of the pictures (tooltip, copy as text); a picture without one gives nothing
const PICTURE_TEXT = {
    'rotate-right': '↻',
    'rotate-left': '↺',
    'green-flag': '⚑',
    'blue-flag': '⚑',
    'microphone': '🎤',
    'speaker': '🔈',
    'eye': '👁',
    'eyeCrossed': '🙈',
    'bin': '🗑',
    'dice': '🎲',
    'hourglass': '⌛',
    'stop': '■',
    'play': '▶',
    'pause': '⏸',
    'resume': '▷',
    'close': '✕',
    'camera': '🎥',
    'video': '🎞',
    'note': '♪',
    'pointer': '🖱',
    'fullscreen': '⛶',
    'width': '↔',
    'height': '↕',
    'key': '🔑',
    'lock': '🔒',
    'pen': '✎',
    'clipboard': '📋',
    'folder': '📁',
    'gamepad': '🎮',
    'list': '☰'
};

// the pictures of the Block wording dictionary, each made once: the drawing copies them
const icons = new Map();
const iconPiece = (name, owner) => {
    if (!icons.has(name)) icons.set(name, makeIcon(name));
    return {picture: {node: icons.get(name), name}, plain: PICTURE_TEXT[name] || '', owner};
};

const svg = (name, attrs, parent) => {
    const el = document.createElementNS(SVG_NS, name);
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(el);
    return el;
};
// an underline: a whole number of screen pixels at any scale and zoom
const hairline = (x1, x2, y, colour, parent) => svg('line', {'x1': x1,
    'x2': x2,
    'y1': y,
    'y2': y,
    'stroke': colour,
    'style': 'stroke-width: var(--pm-hairline, 1px)',
    'vector-effect': 'non-scaling-stroke',
    'shape-rendering': 'crispEdges',
    'pointer-events': 'none'}, parent);

// ---- text widths (canvas, the block font read once from a block text) ----
let measureContext = null;
let blockFont = '';
const widths = new Map();
const measure = (text, font) => {
    const key = `${font}\n${text}`;
    let w = widths.get(key);
    if (w === undefined) {
        if (!measureContext) measureContext = document.createElement('canvas').getContext('2d');
        measureContext.font = font;
        w = measureContext.measureText(text).width;
        widths.set(key, w);
    }
    return w;
};
if (typeof document !== 'undefined' && document.fonts) {
    document.fonts.addEventListener('loadingdone', () => {
        widths.clear();
        blockFont = '';
    });
}
const fontOf = textElement => {
    if (!blockFont && textElement && textElement.isConnected) {
        const style = getComputedStyle(textElement);
        if (style.fontSize) blockFont = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    }
    return blockFont || '500 16px "Helvetica Neue", Helvetica, Arial, sans-serif';
};

// ---- colours: a block's colour, made lighter until it reads on black (3:1) ----
const readable = new Map();
const luminance = hex => {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return (0.2126 * c[0]) + (0.7152 * c[1]) + (0.0722 * c[2]);
};
const onBlack = colour => {
    if (typeof colour !== 'string' || !/^#[0-9a-f]{6}/i.test(colour)) return VALUE;
    let result = readable.get(colour);
    if (result) return result;
    const hex = colour.slice(0, 7);
    result = hex;
    for (let t = 0.1; luminance(result) < 0.1 && t <= 1; t += 0.1) {
        result = `#${[1, 3, 5].map(i => {
            const v = parseInt(hex.slice(i, i + 2), 16);
            return Math.round(v + ((255 - v) * t)).toString(16)
                .padStart(2, '0');
        }).join('')}`;
    }
    readable.set(colour, result);
    return result;
};

// ---- merged blocks: compacted blocks one after another in a stack ----
const folded = block => !!block.collapsed_ && !block.pmExpanding_;
// a compacted block under a compacted block: drawn as part of the block above
const absorbed = block => {
    if (!folded(block)) return false;
    const parent = block.getParent();
    return !!parent && parent.getNextBlock() === block && folded(parent);
};
const headOf = block => {
    let b = block;
    while (absorbed(b)) b = b.getParent();
    return b;
};
const runOf = head => {
    const list = [head];
    for (let n = head.getNextBlock(); n && folded(n); n = n.getNextBlock()) list.push(n);
    return list;
};

export default function patchCollapse (ScratchBlocks) {
    const B = ScratchBlocks;
    if (!B.BlockSvg || B.BlockSvg.pmCollapsePlus) return;
    B.BlockSvg.pmCollapsePlus = true;

    const MSG = {
        compact: 'Compact',
        compactIn: 'Compact In',
        compactScript: 'Compact Script',
        compactAll: 'Compact All',
        unpack: 'Unpack',
        unpackScript: 'Unpack Script',
        unpackAll: 'Unpack All',
        label: 'Label…',
        labelPrompt: 'Label shown in bold at the start of the compacted blocks (leave empty to remove it):',
        labelTitle: 'Label',
        copyText: 'Copy as Text'
    };

    const foldOf = block => block.pmFold_ || {};
    const isArgument = block => B.scratchBlocksUtils.isShadowArgumentReporter(block);
    const chainOf = first => {
        const list = [];
        for (let b = first; b; b = b.getNextBlock()) list.push(b);
        return list;
    };

    // ---- saved state (pmFold_), one undo step with the collapse itself ----
    const setFold = (block, fold) => {
        const old = block.pmFold_ ? JSON.stringify(block.pmFold_) : null;
        const clean = fold && (fold.width || fold.label) ? {
            ...(fold.width ? {width: Math.ceil(fold.width)} : {}),
            ...(fold.label ? {label: fold.label} : {})
        } : null;
        const now = clean ? JSON.stringify(clean) : null;
        if (old === now) return;
        block.pmFold_ = clean || undefined;
        if (B.Events.isEnabled()) B.Events.fire(new B.Events.BlockChange(block, 'pmfold', null, old, now));
    };
    const originalRun = B.Events.Change.prototype.run;
    B.Events.Change.prototype.run = function (forward) {
        if (this.element !== 'pmfold') return originalRun.call(this, forward);
        const block = this.getEventWorkspace_().getBlockById(this.blockId);
        if (!block) return;
        const value = forward ? this.newValue : this.oldValue;
        // through setFold: the VM hears it (undo itself records nothing while it runs)
        setFold(block, value ? JSON.parse(value) : null);
        if (block.rendered) block.render();
    };
    const originalBlockToDom = B.Xml.blockToDom;
    B.Xml.blockToDom = function (block, optNoId) {
        const dom = originalBlockToDom.call(this, block, optNoId);
        if (block.pmFold_) dom.setAttribute('pmfold', JSON.stringify(block.pmFold_));
        return dom;
    };
    const originalDomToBlock = B.Xml.domToBlockHeadless_;
    B.Xml.domToBlockHeadless_ = function (xml, workspace) {
        const block = originalDomToBlock.call(this, xml, workspace);
        const fold = xml.getAttribute && xml.getAttribute('pmfold');
        if (fold) {
            try {
                block.pmFold_ = JSON.parse(fold);
            } catch (e) {
                block.pmFold_ = undefined;
            }
        }
        return block;
    };

    // ---- the summary as a tree: a block's pieces before, between and after its C mouths ----
    // piece: {text | picture | swatch, colour, owner (block the piece belongs to), tight (no space before), bracket,
    // label (a block's own words or picture), field (a field or menu: a line may break before it), full (the whole
    // text of a cut one), underline}
    const english = () => isEnglish(B.ScratchMsgs && B.ScratchMsgs.currentLocale_);
    const shownInput = (block, input) => (block.isCollapsed() ?
        !(block.pmHiddenBefore_ && block.pmHiddenBefore_.has(input)) : input.isVisible());
    const shownField = (block, field) => (block.isCollapsed() ?
        !(block.pmHiddenBefore_ && block.pmHiddenBefore_.has(field)) : field.isVisible());
    const pictureName = src => {
        const match = /([a-z-]+)\.svg$/i.exec(src || '');
        return match ? match[1] : '';
    };
    // no text or value of the block before this field (a verb has a picture only there)
    const startsBlock = (block, field) => {
        for (const input of block.inputList) {
            for (const other of input.fieldRow) {
                if (other === field) return true;
                if (!(other instanceof B.FieldImage) && !other.pmPicture_) return false;
            }
            if (input.connection) return false;
        }
        return true;
    };
    // a menu item in symbols: {rest, name, after}
    const menuItem = field => {
        const text = field.getText();
        const block = field.sourceBlock_;
        if (!english() || !block || field.imageJson_ || (B.FieldVariable && field instanceof B.FieldVariable)) {
            return {rest: text};
        }
        const value = field.getValue();
        // a menu without a name is the symbol menu of a modular block ("and / or / xor"): fixed too
        const fixed = !field.name || isFixedMenu(block.type, field.menuGenerator_);
        // words mode changed the item: start from the text it was made from
        const source = fixed && field.pmSourceOptions_ &&
            field.pmSourceOptions_().find(option => String(option[1]) === String(value));
        return symbolOption(source && typeof source[0] === 'string' ? source[0] : text, value, fixed, block.type);
    };
    const fieldPieces = (field, owner, out, afterMouth) => {
        if ((B.FieldExpandable && field instanceof B.FieldExpandable) ||
            (B.FieldVerticalSeparator && field instanceof B.FieldVerticalSeparator)) return;
        const words = onBlack(owner.getColour());
        const last = out[out.length - 1];
        const afterValue = !!last && !last.label;
        const image = field instanceof B.FieldImage ? {src: field.src_, size: field.size_} :
            field.pmPicture_; // a picture shown as a word in words mode
        if (image) {
            if (afterMouth) return; // the loop arrow under a C mouth
            const size = image.size || {width: PICTURE_SIZE, height: PICTURE_SIZE};
            out.push({picture: {src: image.src, ratio: size.width / (size.height || 1)},
                plain: PICTURE_TEXT[pictureName(image.src)] || field.getText() || '',
                owner,
                label: true});
            return;
        }
        // a label drawn as a picture (Block wording): the picture, never its hidden word
        if (field.iconName_) {
            out.push({...iconPiece(field.iconName_, owner), label: true});
            return;
        }
        if ((B.FieldColourSlider && field instanceof B.FieldColourSlider) ||
            (B.FieldColour && field instanceof B.FieldColour)) {
            out.push({swatch: field.getValue(), plain: field.getValue(), owner, field: true});
            return;
        }
        if (field instanceof B.FieldLabel && !field.EDITABLE) {
            const text = field.getText();
            if (!text) return;
            // the symbols of the Block wording setting, whatever it is set to; a unit sticks to its value
            const block = field.sourceBlock_;
            const source = field.pmSource_ && field.pmSource_.shown === text ? field.pmSource_.text : text;
            const pieces = english() && block && !isOwnText(block.type) ?
                symbolLabel(source, {type: block.type, afterValue, first: startsBlock(block, field)}) : [{text}];
            pieces.forEach((piece, i) => out.push(piece.name ? {...iconPiece(piece.name, owner), label: true} :
                {text: piece.text, colour: words, owner, label: true, tight: !i && afterValue && UNIT.test(piece.text)}));
            return;
        }
        if (B.FieldCheckboxOriginal && field instanceof B.FieldCheckboxOriginal) { // the block's own tick or cross
            const on = String(field.getValue()).toUpperCase() === 'TRUE';
            const node = svg('svg', {viewBox: '-8 -8 16 16'});
            svg('path', {d: on ? B.FieldCheckboxOriginal.SYMBOL_TRUE : B.FieldCheckboxOriginal.SYMBOL_FALSE}, node);
            out.push({picture: {node, name: on ? 'tick' : 'cross'}, plain: on ? '✓' : '✗', owner, field: true});
            return;
        }
        if (field instanceof B.FieldDropdown && !field.getValue()) {
            out.push({text: '?', colour: DIM, owner, field: true});
            return;
        }
        // a menu item drawn with a picture (Block wording): the picture and the words beside it stay on one line
        const item = field instanceof B.FieldDropdown ? menuItem(field) : {rest: field.getText()};
        const text = item.rest;
        const chars = Array.from(text);
        const cut = chars.length > MAX_TEXT;
        const shown = item.name && !text ? [] : [{text: text === '' ? '""' : (cut ? `${chars.slice(0, MAX_TEXT - 1).join('')}…` : text),
            ...(cut ? {full: text} : {}),
            colour: VALUE,
            owner}];
        if (item.name) shown.splice(item.after ? 1 : 0, 0, iconPiece(item.name, owner));
        shown[0].field = true;
        out.push(...shown);
    };
    const shapeBrackets = block => {
        if (isArgument(block)) return BRACKETS.round;
        const shape = block.getOutputShape();
        if (shape === B.OUTPUT_SHAPE_HEXAGONAL) return BRACKETS.hexagon;
        if (shape === B.OUTPUT_SHAPE_SQUARE) return BRACKETS.square;
        return BRACKETS.round;
    };
    // "⟦" then the first piece inside with no space, "⟧" right after the last one
    const flatten = (node, out) => {
        node.parts.forEach((part, i) => {
            out.push(...part);
            if (i < node.mouths.length) {
                const colour = onBlack(node.block.getColour());
                out.push({text: BRACKETS.mouth[0], colour, owner: node.block, bracket: true, tight: node.joinMouth});
                const start = out.length;
                node.mouths[i].forEach(inner => flatten(inner, out));
                if (out.length > start) out[start] = {...out[start], tight: true};
                out.push({text: BRACKETS.mouth[1], colour, owner: node.block, bracket: true, tight: true});
            }
        });
        return out;
    };
    // a word cut from a label, and the label with it when nothing is left
    const cutWord = (part, at, word) => {
        const piece = part[at];
        if (!piece.label || !piece.text || !word.test(piece.text)) return;
        const text = piece.text.replace(word, '').trim();
        if (text) part[at] = {...piece, text};
        else part.splice(at, 1);
    };
    // short forms of a block's own words (English only, like the Block wording rules)
    const shorten = node => {
        if (!english()) return;
        const {block, parts, mouths} = node;
        if (isOwnText(block.type)) return;
        // "repeat 10 ⟦" → "10×⟦": clear only because of the mouth after it
        if (block.type === 'control_repeat') {
            const first = parts[0];
            const at = first.findIndex(p => p.label && p.text === 'repeat');
            if (at >= 0) {
                first.splice(at, 1);
                if (first.length) first[0] = {...first[0], tight: false};
                first.push({text: '×', colour: onBlack(block.getColour()), owner: block, label: true, tight: true});
                node.joinMouth = true;
            }
        }
        // "when" at the start of a hat: the shape says it
        const start = parts[0][0];
        if (start && start.label && start.text && !block.previousConnection && !block.outputConnection) {
            cutWord(parts[0], 0, /^when\b\s*/);
        }
        // "color" beside a colour swatch: "set pen color to ■" → "set pen to ■", "random ■ color" → "random ■"
        for (const part of parts) {
            for (let i = part.length - 1; i >= 0; i--) {
                if (part[i].swatch === undefined || part[i].owner !== block) continue;
                if (part[i + 1] && part[i + 1].owner === block) cutWord(part, i + 1, /^color\b\s*/);
                if (i && part[i - 1].owner === block) cutWord(part, i - 1, /\bcolor\b\s*(?=(to)?$)/);
            }
        }
        // "then" / "do" right before a mouth: the mouth says it
        for (let i = 0; i < mouths.length; i++) {
            const part = parts[i];
            const last = part[part.length - 1];
            if (last && last.label && /^(then|do)$/.test(last.text) && last.owner === block) part.pop();
        }
    };
    const tree = (block, owner) => {
        const node = {block, parts: [[]], mouths: []};
        let part = node.parts[0];
        for (const input of block.inputList) {
            if (input.name === '_TEMP_COLLAPSED_INPUT' || !shownInput(block, input)) continue;
            for (const field of input.fieldRow) {
                if (shownField(block, field)) fieldPieces(field, owner, part, node.mouths.length > 0);
            }
            if (input.type === B.NEXT_STATEMENT) {
                const first = input.connection && input.connection.targetBlock();
                if (first && first.isShadow()) { // a define block's own words and arguments
                    part.push(...flatten(tree(first, owner), []));
                    continue;
                }
                node.mouths.push(first ? chainOf(first).map(b => tree(b, b)) : []);
                part = [];
                node.parts.push(part);
            } else if (input.connection) {
                const target = input.connection.targetBlock();
                if (!target) {
                    part.push({text: '?', colour: DIM, owner, field: true});
                } else if (target.isShadow() && !isArgument(target)) {
                    part.push(...flatten(tree(target, owner), []));
                } else {
                    const [open, close] = shapeBrackets(target);
                    const colour = onBlack(target.getColour());
                    const inner = flatten(tree(target, target), []);
                    if (inner.length) inner[0] = {...inner[0], tight: true};
                    part.push({text: open, colour, owner: target, bracket: true},
                        ...inner, {text: close, colour, owner: target, bracket: true, tight: true});
                }
            }
        }
        if (block === owner) shorten(node);
        return node;
    };
    // what makes two blocks look the same in a summary
    const pieceKey = p => {
        if (p.picture) return `${p.picture.src || p.picture.name || ''}|${p.plain || ''}`;
        if (p.swatch) return `#${p.swatch}`;
        return p.full || p.text;
    };
    const keyOf = node => `${node.block.type}\n${flatten(node, []).map(pieceKey)
        .join('\u0001')}`;

    // ---- units: what can start a line. A block's own summary is one unit; "⟧" sticks to the unit before it and the
    // first unit inside a mouth to the "⟦" before it ----
    const unitsOf = (node, out) => {
        const colour = onBlack(node.block.getColour());
        const open = {text: BRACKETS.mouth[0], colour, owner: node.block, bracket: true, tight: node.joinMouth};
        const close = {text: BRACKETS.mouth[1], colour, owner: node.block, bracket: true, tight: true};
        out.push({pieces: [...node.parts[0], ...(node.mouths.length ? [open] : [])]});
        node.mouths.forEach((mouth, i) => {
            const first = out.length;
            chainUnits(mouth, out);
            // "⟦" never ends a line: the first block inside stays on its line, with no space
            if (out.length > first) {
                out[first].glue = true;
                out[first].pieces[0] = {...out[first].pieces[0], tight: true};
            }
            const after = node.parts[i + 1];
            const more = i + 1 < node.mouths.length;
            out.push({pieces: [close], glue: true});
            if (after.length) out.push({pieces: [...after, ...(more ? [{...open, tight: false}] : [])]});
            else if (more) out.push({pieces: [{...open, tight: true}], glue: true});
        });
    };
    // identical blocks one after another: shown once, then "×n" underlined in their colour
    const chainUnits = (nodes, out) => {
        const keys = nodes.map(keyOf);
        for (let i = 0; i < nodes.length;) {
            let j = i + 1;
            while (j < nodes.length && keys[j] === keys[i]) j++;
            unitsOf(nodes[i], out);
            if (j - i > 1) {
                out[out.length - 1].pieces.push({text: `×${j - i}`,
                    colour: onBlack(nodes[i].block.getColour()),
                    owner: nodes[i].block,
                    underline: true});
            }
            i = j;
        }
        return out;
    };
    const summaryUnits = block => chainUnits(runOf(block).map(b => tree(b, b)), []);

    // ---- plain text (tooltips, Copy as Text): what is shown, cut texts whole ----
    const plain = pieces => {
        let text = '';
        for (const p of pieces) {
            const t = p.full || (p.text === undefined ? (p.plain || '') : p.text);
            if (!t) continue;
            text += (text && !p.tight ? ' ' : '') + t;
        }
        return text;
    };
    const textLines = (nodes, indent, lines) => {
        nodes.forEach(node => {
            lines.push(indent + plain(node.parts[0]) + (node.mouths.length ? ` ${BRACKETS.mouth[0]}` : ''));
            node.mouths.forEach((mouth, j) => {
                textLines(mouth, `${indent}    `, lines);
                const after = plain(node.parts[j + 1]);
                const more = j + 1 < node.mouths.length;
                const tail = (after ? ` ${after}` : '') + (more ? ` ${BRACKETS.mouth[0]}` : '');
                lines.push(`${indent}${BRACKETS.mouth[1]}${tail}`);
            });
        });
        return lines;
    };
    const copyAsText = block => {
        const root = block.outputConnection ? block : block.getRootBlock();
        const nodes = root.outputConnection ? [tree(root, root)] : chainOf(root).map(b => tree(b, b));
        const text = textLines(nodes, '', []).join('\n');
        if (navigator.clipboard) navigator.clipboard.writeText(text);
    };

    // ---- many blocks at once: summaries drawn once at the end ----
    // (also the C blocks around them, the code area's size and pushing loose blocks away from the stack: each was
    // done again after every block, the last one for the whole stack each time)
    let quiet = 0;
    const skipped = new Set();
    const around = new Set();
    const resized = new Set();
    const bumped = new Set();
    const batch = fn => {
        quiet++;
        try {
            fn();
        } finally {
            quiet--;
        }
        if (quiet) return;
        const list = [...skipped];
        skipped.clear();
        for (const b of list) if (b.workspace && b.rendered && folded(b) && !absorbed(b)) b.render();
        const outer = [...around];
        around.clear();
        for (const b of outer) if (b.workspace && b.rendered) b.render(true);
        const areas = [...resized];
        resized.clear();
        for (const ws of areas) ws.resizeContents();
        const roots = [...bumped];
        bumped.clear();
        for (const b of roots) if (b.workspace) b.bumpNeighbours_();
    };
    const originalBump = B.BlockSvg.prototype.bumpNeighbours_;
    B.BlockSvg.prototype.bumpNeighbours_ = function () {
        if (!quiet) return originalBump.call(this);
        if (this.workspace) bumped.add(this.getRootBlock());
    };
    const originalResizeContents = B.WorkspaceSvg.prototype.resizeContents;
    B.WorkspaceSvg.prototype.resizeContents = function () {
        if (!quiet) return originalResizeContents.call(this);
        resized.add(this);
    };

    // ---- the field drawn in a collapsed block's row ----
    function FoldField () {
        B.Field.call(this, '');
    }
    FoldField.prototype = Object.create(B.Field.prototype);
    FoldField.prototype.constructor = FoldField;
    FoldField.prototype.EDITABLE = false;
    FoldField.prototype.SERIALIZABLE = false;
    FoldField.prototype.init = function () {
        if (this.fieldGroup_) return;
        this.fieldGroup_ = svg('g', {class: 'pmFold'});
        if (!this.visible_) this.fieldGroup_.style.display = 'none';
        this.sourceBlock_.getSvgRoot().appendChild(this.fieldGroup_);
        // by position, so the spaces between pieces belong to a block too
        this.fieldGroup_.addEventListener('mousemove', e => this.hover_(this.pieceAt_(e.clientX, e.clientY)));
        this.fieldGroup_.addEventListener('mouseleave', () => this.hover_(null));
        this.size_.width = 0;
    };
    FoldField.prototype.getSize = function () {
        if (!this.size_.width && this.fieldGroup_) this.render_();
        return this.size_;
    };
    FoldField.prototype.updateWidth = function () {};
    FoldField.prototype.render_ = function () {
        const block = this.sourceBlock_;
        const group = this.fieldGroup_;
        if (!block || !group) return;
        while (group.firstChild) group.removeChild(group.firstChild);
        if (quiet) { // drawn once, after many blocks were compacted or unpacked at once
            skipped.add(block);
            this.pmPieces_ = [];
            this.pmMarks_ = null;
            this.text_ = '';
            this.size_.width = 1;
            this.size_.height = LINE_HEIGHT;
            return;
        }
        const probe = svg('text', {class: 'blocklyText'}, group);
        const font = fontOf(probe);
        group.removeChild(probe);
        const space = measure(' ', font);
        const units = summaryUnits(block);
        // groups: a unit with the units glued after it ("⟦" and the first block inside, "⟧"); each piece knows the
        // space before it (left out at the start of a line); a group breaks only before a field or menu
        const groups = [];
        for (const unit of units) {
            const items = unit.pieces.map(piece => {
                const p = {...piece}; // a bracket piece can be shared: each place gets its own
                if (p.picture) p.width = PICTURE_SIZE * (p.picture.ratio || 1);
                else if (p.swatch) p.width = PICTURE_SIZE * 0.75;
                else p.width = measure(p.text, font);
                p.gap = p.tight ? 0 : space;
                return p;
            });
            if (!items.length) continue;
            const last = groups[groups.length - 1];
            if (unit.glue && last) last.items.push(...items);
            else groups.push({items});
        }
        let widest = 0;
        let total = 0;
        for (const g of groups) {
            g.segments = [];
            for (const p of g.items) {
                const seg = g.segments[g.segments.length - 1];
                if (!seg || (p.field && seg.items.length && !p.tight)) {
                    g.segments.push({items: [p], width: p.width});
                } else {
                    seg.items.push(p);
                    seg.width += p.gap + p.width;
                }
            }
            for (const seg of g.segments) {
                widest = Math.max(widest, seg.width);
                total += seg.items[0].gap + seg.width;
            }
        }
        // the label: bold, always underlined in white, at the start of the first line
        const label = foldOf(block).label;
        const labelFont = `bold ${font.replace(/^\S+ /, '')}`;
        const labelWidth = label ? measure(label, labelFont) : 0;
        const minWidth = Math.max(widest, labelWidth);
        this.pmMinWidth_ = minWidth;
        const lay = limit => {
            const lines = [[]];
            let x = labelWidth;
            let width = labelWidth;
            for (const g of groups) {
                for (const seg of g.segments) {
                    if (x && x + seg.items[0].gap + seg.width > limit + 0.01) { // a hair over from adding up decimal widths still fits
                        lines.push([]);
                        x = 0;
                    }
                    const line = lines[lines.length - 1];
                    for (const p of seg.items) {
                        if (x) x += p.gap;
                        p.x = x;
                        line.push(p);
                        x += p.width;
                    }
                    width = Math.max(width, x);
                }
            }
            return {lines, width};
        };
        // the width: the one set by dragging, else about square, at most half the code area
        let laid;
        const set = foldOf(block).width;
        if (set) {
            laid = lay(Math.max(set, minWidth));
        } else {
            const ws = block.workspace;
            const metrics = ws && !ws.isFlyout && ws.getMetrics ? ws.getMetrics() : null;
            const half = metrics && metrics.viewWidth > 0 ? metrics.viewWidth / (ws.scale || 1) / 2 : Infinity;
            const most = Math.max(minWidth, half);
            let limit = Math.min(most, Math.max(minWidth, Math.sqrt((total + labelWidth) * LINE_HEIGHT)));
            for (let i = 0; i < 8; i++) {
                laid = lay(limit);
                const height = laid.lines.length * LINE_HEIGHT;
                if (height <= laid.width + LINE_HEIGHT || limit >= most) break;
                limit = Math.min(most, limit + Math.max(LINE_HEIGHT, (height - laid.width) / 2));
            }
        }
        const {lines, width} = laid;
        // drawing: one text per line, pictures beside it, over an invisible area that catches the pointer everywhere
        svg('rect', {'x': 0,
            'y': 0,
            'width': Math.max(1, width),
            'height': lines.length * LINE_HEIGHT,
            'fill-opacity': 0,
            'pointer-events': 'all'}, group);
        if (label) {
            const t = svg('text', {'class': 'blocklyText',
                'x': 0,
                'y': LINE_HEIGHT / 2,
                'dominant-baseline': 'central',
                'style': `fill:${VALUE};font-weight:bold`}, group);
            t.textContent = label;
            hairline(0, labelWidth, LINE_HEIGHT - 2, VALUE, group);
        }
        const pieces = [];
        lines.forEach((line, row) => {
            const mid = (row * LINE_HEIGHT) + (LINE_HEIGHT / 2);
            const text = svg('text', {'class': 'blocklyText', 'y': mid, 'dominant-baseline': 'central'}, group);
            for (const p of line) {
                p.row = row;
                pieces.push(p);
                if (p.picture) {
                    const h = PICTURE_SIZE;
                    const y = mid - (h / 2);
                    if (p.picture.node) {
                        p.el = p.picture.node.cloneNode(true);
                        p.el.removeAttribute('transform'); // its place on the block
                        p.el.style.display = '';
                        p.el.setAttribute('x', p.x);
                        p.el.setAttribute('y', y);
                        p.el.setAttribute('width', p.width);
                        p.el.setAttribute('height', h);
                        p.el.style.fill = VALUE;
                        group.appendChild(p.el);
                    } else {
                        p.el = svg('image', {x: p.x, y, width: p.width, height: h}, group);
                        p.el.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', p.picture.src);
                    }
                } else if (p.swatch) {
                    const s = p.width;
                    p.el = svg('rect', {'x': p.x,
                        'y': mid - (s / 2),
                        'width': s,
                        'height': s,
                        'fill': p.swatch,
                        'stroke': DIM,
                        'style': 'stroke-width: var(--pm-hairline, 1px)',
                        'vector-effect': 'non-scaling-stroke'}, group);
                } else {
                    p.el = svg('tspan', {x: p.x, style: `fill:${p.colour}`}, text);
                    p.el.textContent = p.text;
                }
                if (p.underline) hairline(p.x, p.x + p.width, (row * LINE_HEIGHT) + LINE_HEIGHT - 2, p.colour, group);
            }
        });
        this.pmPieces_ = pieces;
        this.pmTitle_ = svg('title', {}, group);
        this.pmMarks_ = svg('g', {}, group);
        this.text_ = plain(units.flatMap(u => u.pieces));
        this.size_.width = Math.max(1, width);
        this.size_.height = lines.length * LINE_HEIGHT;
    };
    // the piece under the pointer: on its line, the last piece starting at or before it (the space after a piece is
    // that piece's), else the line's first
    FoldField.prototype.pieceAt_ = function (clientX, clientY) {
        const group = this.fieldGroup_;
        const matrix = group && group.getScreenCTM();
        if (!matrix) return null;
        const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
        const row = Math.floor(point.y / LINE_HEIGHT);
        let found = null;
        for (const p of this.pmPieces_ || []) {
            if (p.row !== row) continue;
            if (!found || p.x <= point.x) found = p;
            if (p.x > point.x) break;
        }
        return found;
    };
    // hovering one block's summary: underline it (with what is inside it), light its brackets, tooltip
    FoldField.prototype.hover_ = function (hit) {
        const pieces = this.pmPieces_ || [];
        const marks = this.pmMarks_;
        if (!marks) return;
        while (marks.firstChild) marks.removeChild(marks.firstChild);
        for (const p of pieces) if (p.bracket && p.lit) {
            p.el.style.fill = p.colour;
            p.lit = false;
        }
        const owner = hit && hit.owner;
        this.pmHover_ = owner || null;
        if (!owner) {
            this.pmTitle_.textContent = '';
            return;
        }
        const inside = p => {
            for (let b = p.owner; b; b = b.getSurroundParent()) {
                if (b === owner) return true;
                if (b === this.sourceBlock_) return false;
            }
            return false;
        };
        const lit = pieces.filter(inside);
        this.pmTitle_.textContent = plain(lit);
        const colour = onBlack(owner.getColour());
        const rows = new Map();
        for (const p of lit) {
            if (p.bracket && p.owner === owner) {
                p.el.style.fill = VALUE;
                p.lit = true;
            }
            const r = rows.get(p.row) || {from: p.x, to: p.x + p.width};
            r.from = Math.min(r.from, p.x);
            r.to = Math.max(r.to, p.x + p.width);
            rows.set(p.row, r);
        }
        for (const [row, r] of rows) {
            hairline(r.from, r.to, (row * LINE_HEIGHT) + LINE_HEIGHT - 2, colour, marks);
        }
    };
    B.Block.prototype.pmCollapsedField_ = function () {
        return new FoldField();
    };

    // ---- collapsing: remember what was hidden before ----
    const originalSetCollapsed = B.BlockSvg.prototype.setCollapsed;
    B.BlockSvg.prototype.setCollapsed = function (collapsed) {
        if (collapsed !== this.collapsed_) {
            if (collapsed) {
                const hidden = new Set();
                for (const input of this.inputList) {
                    if (!input.isVisible()) hidden.add(input);
                    for (const field of input.fieldRow) if (!field.isVisible()) hidden.add(field);
                }
                this.pmHiddenBefore_ = hidden;
            } else {
                removeOverlay(this);
                // Blockly draws the block while it takes the summary away (collapsed_ still true): no handle or
                // black fill may come back from those drawings
                this.pmExpanding_ = true;
                try {
                    return originalSetCollapsed.call(this, collapsed);
                } finally {
                    this.pmExpanding_ = false;
                    removeOverlay(this);
                }
            }
        }
        return originalSetCollapsed.call(this, collapsed);
    };
    // any block may be compacted, merged blocks need it (a block without inputs, a hat, a define block)
    B.Block.prototype.pmCanCollapse_ = function () {
        return this.isCollapsed() || !this.isShadow();
    };
    // hidden: compacted itself, or inside a compacted block (not under it)
    B.Block.prototype.pmCollapseHidden_ = function () {
        if (this.isCollapsed()) return true;
        for (let a = this, b; (b = a.getParent()); a = b) if (b.isCollapsed() && b.getNextBlock() !== a) return true;
        return false;
    };
    // inputs made again while collapsed (a custom block edited, a modular block changed, undo): fold them too, and
    // keep the summary as the last row
    const refold = block => {
        let temp = block.getInput('_TEMP_COLLAPSED_INPUT');
        const list = block.inputList;
        for (const input of list) {
            if (input === temp) continue;
            if (input.isVisible()) {
                input.setVisible(false);
                continue;
            }
            // a hidden input that got a field or a block after it was hidden
            for (const field of input.fieldRow) if (field.isVisible()) field.setVisible(false);
            const target = input.connection && input.connection.targetBlock();
            if (target && target.getSvgRoot().style.display !== 'none') {
                target.getSvgRoot().style.display = 'none';
                target.rendered = false;
            }
        }
        if (temp && list[list.length - 1] === temp) return;
        const rendered = block.rendered;
        block.rendered = false; // no drawing from inside appendDummyInput / appendField: this is drawing already
        try {
            if (temp) {
                list.splice(list.indexOf(temp), 1);
                list.push(temp);
            } else {
                temp = block.appendDummyInput('_TEMP_COLLAPSED_INPUT').appendField(block.pmCollapsedField_());
            }
        } finally {
            block.rendered = rendered;
        }
        temp.init();
    };

    // ---- merged blocks: the connections inside one are hidden, so nothing can be dropped between its blocks ----
    const insideFolded = block => {
        for (let a = block, b; (b = a.getParent()); a = b) if (b.collapsed_ && b.getNextBlock() !== a) return true;
        return false;
    };
    const setHid = (block, connection, hide, key) => {
        if (!connection) return;
        if (hide) {
            block[key] = true;
            if (!connection.hidden_) connection.setHidden(true);
        } else if (block[key]) {
            block[key] = false;
            if (!insideFolded(block)) connection.setHidden(false); // a compacted block around it keeps it hidden
        }
    };
    // Blockly shows connections again in many places (a loaded stack a moment later, an expanded C block): the
    // ones inside a merged block stay hidden
    const originalSetHidden = B.RenderedConnection.prototype.setHidden;
    B.RenderedConnection.prototype.setHidden = function (hidden) {
        const block = this.sourceBlock_;
        const keep = !hidden && block && ((block.pmHidPrev_ && this === block.previousConnection) ||
            (block.pmHidNext_ && this === block.nextConnection));
        return originalSetHidden.call(this, hidden || keep);
    };
    const syncConnections = block => {
        const next = block.getNextBlock();
        setHid(block, block.previousConnection, absorbed(block), 'pmHidPrev_');
        setHid(block, block.nextConnection, !!next && absorbed(next), 'pmHidNext_');
        // the connection above it belongs to the block before it, which is not drawn again for this
        const parent = block.getParent();
        if (parent && parent.getNextBlock() === block) {
            setHid(parent, parent.nextConnection, absorbed(block), 'pmHidNext_');
        }
    };
    // a head whose run changed is drawn again once the current change is done (a whole stack loads one block at a
    // time: drawing the head after each would cost the square of the stack's length)
    const pendingHeads = new Set();
    const redrawHead = block => {
        const head = headOf(block);
        if (!folded(head) || pendingHeads.has(head)) return;
        if (!pendingHeads.size) {
            Promise.resolve().then(() => {
                const list = [...pendingHeads];
                pendingHeads.clear();
                for (const h of list) if (h.workspace && h.rendered && folded(h) && !absorbed(h)) h.render();
            });
        }
        pendingHeads.add(head);
    };
    // the next block's place in the run changed: draw it again (as part of this block or as its own)
    const syncNext = block => {
        const next = block.getNextBlock();
        if (next && next.rendered && !!next.pmAbsorbed_ !== absorbed(next)) next.render(false);
    };
    // a block merged into the one above: nothing drawn, no room taken, the blocks under it in its place
    const renderAbsorbed = (block, optBubble) => {
        const was = !!block.pmAbsorbed_;
        const oldHeight = block.height;
        block.rendered = true;
        block.pmAbsorbed_ = true;
        removeOverlay(block);
        const next = block.getNextBlock();
        const keep = next && next.getSvgRoot();
        const hid = block.pmAbsorbHid_ || (block.pmAbsorbHid_ = []);
        for (const child of block.getSvgRoot().children) {
            if (child !== keep && child.style.display !== 'none') {
                child.style.display = 'none';
                hid.push(child);
            }
        }
        block.height = 0;
        block.width = 0;
        const xy = block.getRelativeToSurfaceXY();
        for (const connection of [block.previousConnection, block.nextConnection]) {
            if (!connection) continue;
            connection.setOffsetInBlock(B.BlockSvg.NOTCH_WIDTH, 0); // where the previous connection always is
            connection.moveToOffset(xy);
        }
        if (block.nextConnection && block.nextConnection.isConnected()) block.nextConnection.tighten_();
        syncConnections(block);
        syncNext(block);
        if (!was) redrawHead(block);
        if (optBubble === false || (was && oldHeight === 0)) return;
        // the stack got shorter: the C block around it (or the code area) follows
        let k = block;
        let p = block.getParent();
        while (p && p.getNextBlock() === k) {
            k = p;
            p = p.getParent();
        }
        if (p && quiet) around.add(p);
        else if (p) p.render(true);
        else B.resizeSvgContents(block.workspace);
    };
    const unabsorb = block => {
        block.pmAbsorbed_ = false;
        for (const el of block.pmAbsorbHid_ || []) el.style.display = '';
        block.pmAbsorbHid_ = [];
        const parent = block.getParent();
        if (parent && folded(parent) && parent.getNextBlock() === block) redrawHead(parent);
    };

    // ---- drawing: black fill and right-edge handle ----
    const originalRender = B.BlockSvg.prototype.render;
    B.BlockSvg.prototype.render = function (optBubble) {
        if (absorbed(this)) return renderAbsorbed(this, optBubble);
        if (this.pmAbsorbed_) unabsorb(this);
        pendingHeads.delete(this);
        if (folded(this)) {
            refold(this);
            const input = this.getInput('_TEMP_COLLAPSED_INPUT');
            const field = input && input.fieldRow[0];
            if (field) field.size_.width = 0;
        }
        const result = originalRender.call(this, optBubble);
        if (folded(this) && this.svgPath_) {
            this.svgPath_.setAttribute('fill', BACKGROUND);
            this.pmBlack_ = true;
            drawOverlay(this);
        } else if (this.pmBlack_) {
            this.pmBlack_ = false;
            this.updateColour();
        }
        syncConnections(this);
        syncNext(this);
        return result;
    };
    const originalUpdateColour = B.BlockSvg.prototype.updateColour;
    B.BlockSvg.prototype.updateColour = function () {
        originalUpdateColour.call(this);
        if (folded(this) && this.svgPath_) this.svgPath_.setAttribute('fill', BACKGROUND);
    };
    // a merged block ends like its last block: no bottom tab after a cap block
    const originalDrawBottom = B.BlockSvg.prototype.renderDrawBottom_;
    B.BlockSvg.prototype.renderDrawBottom_ = function (steps, cursorY) {
        const next = this.nextConnection;
        const after = next && next.targetBlock();
        if (!after || !absorbed(after)) return originalDrawBottom.call(this, steps, cursorY);
        const run = runOf(this);
        if (run[run.length - 1].nextConnection) return originalDrawBottom.call(this, steps, cursorY);
        this.nextConnection = null;
        try {
            return originalDrawBottom.call(this, steps, cursorY);
        } finally {
            this.nextConnection = next;
            next.setOffsetInBlock(B.BlockSvg.NOTCH_WIDTH, cursorY);
        }
    };
    // a merged block's hidden blocks take no room
    const originalHeightWidth = B.BlockSvg.prototype.getHeightWidth;
    B.BlockSvg.prototype.getHeightWidth = function () {
        if (!this.pmAbsorbed_) return originalHeightWidth.call(this);
        const next = this.getNextBlock();
        return next ? next.getHeightWidth() :
            {height: B.BlockSvg.NOTCH_HEIGHT, width: 0};
    };

    const removeOverlay = block => {
        if (block.pmHandle_) block.pmHandle_.remove();
        block.pmHandle_ = null;
    };
    const drawOverlay = block => {
        if (block.isInFlyout || block.isInsertionMarker()) return;
        const root = block.getSvgRoot();
        const scale = block.workspace.scale || 1;
        const handleWidth = Math.max(HANDLE_WIDTH, 16 / scale); // at least 16 screen pixels for fingers
        if (!block.pmHandle_) {
            block.pmHandle_ = svg('rect', {'class': 'pmFoldHandle',
                'fill': BACKGROUND,
                'fill-opacity': 0,
                'style': 'cursor: ew-resize'});
            bindHandle(block, block.pmHandle_);
        }
        const handle = block.pmHandle_;
        handle.setAttribute('x', block.width - (handleWidth * 2 / 3));
        handle.setAttribute('y', 0);
        handle.setAttribute('width', handleWidth);
        handle.setAttribute('height', block.height);
        root.appendChild(handle);
    };

    // right edge: drag changes the width (snapping to whole summaries), a click expands
    const bindHandle = (block, handle) => {
        const stop = e => e.stopPropagation();
        handle.addEventListener('mousedown', stop);
        handle.addEventListener('touchstart', stop);
        handle.addEventListener('pointerdown', e => {
            if (e.button !== 0 || block.workspace.options.readOnly) return;
            e.preventDefault();
            e.stopPropagation();
            const scale = block.workspace.scale || 1;
            const field = block.getInput('_TEMP_COLLAPSED_INPUT').fieldRow[0];
            const startWidth = field.getSize().width;
            const startX = e.clientX;
            const before = {...foldOf(block)};
            let moved = false;
            const move = ev => {
                const dx = (ev.clientX - startX) / scale;
                if (!moved && Math.abs(ev.clientX - startX) < 3) return;
                moved = true;
                block.pmFold_ = {...before, width: Math.max(field.pmMinWidth_ || 1, startWidth + dx)};
                block.render();
            };
            const up = () => {
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
                window.removeEventListener('pointercancel', up);
                if (!moved) {
                    expand(block);
                    return;
                }
                // keep the width the summary really takes, so the next drag starts from what is seen
                const width = field.getSize().width;
                block.pmFold_ = before.width || before.label ? before : undefined;
                setFold(block, {...before, width});
                block.render();
            };
            // on the window: drawing the block again moves the handle, which would end a pointer capture
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
        });
    };

    // ---- deleting a merged block deletes all of it (what is seen as one block); the blocks under it close up ----
    const originalDispose = B.BlockSvg.prototype.dispose;
    B.BlockSvg.prototype.dispose = function (healStack, animate) {
        const run = healStack && this.workspace && folded(this) && !absorbed(this) ? runOf(this) : null;
        if (!run || run.length < 2) return originalDispose.call(this, healStack, animate);
        const after = run[run.length - 1].getNextBlock();
        const above = this.previousConnection && this.previousConnection.targetConnection;
        if (after) after.unplug(false);
        originalDispose.call(this, false, animate);
        if (after && above && after.previousConnection) above.connect(after.previousConnection);
    };
    const originalDeleteOption = B.ContextMenu.blockDeleteOption;
    B.ContextMenu.blockDeleteOption = function (block) {
        const option = originalDeleteOption.call(this, block);
        const run = folded(block) && !absorbed(block) ? runOf(block) : [block];
        if (run.length < 2) return option;
        const after = run[run.length - 1].getNextBlock();
        const count = block.getDescendants(false, true).length - (after ? after.getDescendants(false, true).length : 0);
        option.text = count === 1 ? B.Msg.DELETE_BLOCK : B.Msg.DELETE_X_BLOCKS.replace('%1', String(count));
        return option;
    };

    // ---- actions ----
    const group = fn => {
        if (B.Events.getGroup()) return fn();
        B.Events.setGroup(true);
        try {
            fn();
        } finally {
            B.Events.setGroup(false);
        }
    };
    // compact blocks one by one (one undo step)
    const compactBlocks = blocks => group(() => {
        const todo = blocks.filter(b => !b.isCollapsed() && b.pmCanCollapse_());
        if (!todo.length) return;
        const set = new Set(todo);
        batch(() => todo.forEach(b => b.setCollapsed(true)));
        // the selection stays visible: a block merged into the one above passes it to that one
        const selected = B.selected;
        if (selected && set.has(selected) && absorbed(selected)) headOf(selected).select();
    });
    const unpackBlocks = blocks => group(() => batch(() => {
        for (const b of blocks) if (b.isCollapsed()) b.setCollapsed(false);
    }));
    // a compacted block is unpacked with the blocks merged with it: what is seen as one block
    const expand = block => unpackBlocks(runOf(headOf(block)));
    // Unpack and double-click: only the block underlined under the pointer (the one of the merged block whose summary
    // holds it), else all of it
    const hoveredIn = block => {
        const input = headOf(block).getInput('_TEMP_COLLAPSED_INPUT');
        return (input && input.fieldRow[0].pmHover_) || null;
    };
    const unpackHovered = (block, hovered = hoveredIn(block)) => {
        const run = runOf(headOf(block));
        for (let b = hovered; b; b = b.getSurroundParent()) {
            if (run.includes(b)) return unpackBlocks([b]);
        }
        expand(block);
    };
    const mouthsOf = block => block.inputList
        .filter(input => input.type === B.NEXT_STATEMENT && input.connection && input.connection.targetBlock() &&
            !input.connection.targetBlock().isShadow())
        .map(input => input.connection.targetBlock());
    const insideOf = block => mouthsOf(block).flatMap(chainOf);
    // a script's own blocks: a reporter alone, or each block of the stack (what is inside them is in their summary)
    const scriptOf = block => {
        const root = block.getRootBlock();
        return root.outputConnection ? [root] : chainOf(root);
    };
    const compactedIn = block => block.getRootBlock().getDescendants(false)
        .filter(b => b.isCollapsed());
    const toggleScript = block => {
        const own = scriptOf(block);
        if (own.every(b => b.isCollapsed())) unpackBlocks(compactedIn(block));
        else compactBlocks(own);
    };
    const toggleBlock = block => {
        if (block.isCollapsed()) expand(block);
        else compactBlocks([block]);
    };
    // search results, go to definition, jumps: open what hides the block
    B.pmRevealBlock = block => {
        if (!block || block.isInFlyout) return;
        const closed = absorbed(block) ? [block] : [];
        for (let a = block, b; (b = a.getParent()); a = b) {
            if (b.isCollapsed() && b.getNextBlock() !== a) closed.push(b);
        }
        if (closed.length) group(() => {
            for (let i = closed.length - 1; i >= 0; i--) closed[i].setCollapsed(false);
        });
    };
    const originalCenter = B.WorkspaceSvg.prototype.centerOnBlock;
    B.WorkspaceSvg.prototype.centerOnBlock = function (id) {
        if (!this.isFlyout) B.pmRevealBlock(this.getBlockById(id));
        return originalCenter.call(this, id);
    };

    // block menu
    B.ContextMenu.pmFoldOptions_ = function (block, options) {
        const add = (text, callback) => options.push({enabled: true, text, callback});
        const own = scriptOf(block);
        const stack = own.length > 1;
        if (block.isCollapsed()) {
            const run = runOf(headOf(block));
            const hovered = hoveredIn(block); // taken now: the pointer leaves the summary for the menu
            add(MSG.unpack, () => unpackHovered(block, hovered));
            if (stack && own.some(b => !b.isCollapsed())) add(MSG.compactScript, () => compactBlocks(own));
            if (stack && compactedIn(block).length > run.length) {
                add(MSG.unpackScript, () => unpackBlocks(compactedIn(block)));
            }
            add(MSG.label, () => {
                B.prompt(MSG.labelPrompt, foldOf(block).label || '', value => {
                    if (value === null || value === undefined) return;
                    group(() => setFold(block, {...foldOf(block), label: String(value).trim()}));
                    block.render();
                }, MSG.labelTitle, B.BROADCAST_MESSAGE_VARIABLE_TYPE);
            });
        } else {
            if (block.pmCanCollapse_()) add(MSG.compact, () => compactBlocks([block]));
            const inside = insideOf(block);
            if (inside.some(b => !b.isCollapsed())) add(MSG.compactIn, () => compactBlocks(inside));
            if (stack && own.some(b => b !== block && !b.isCollapsed())) {
                add(MSG.compactScript, () => compactBlocks(own));
            }
            if (stack && compactedIn(block).length) add(MSG.unpackScript, () => unpackBlocks(compactedIn(block)));
        }
        add(MSG.copyText, () => copyAsText(block));
    };
    // code area menu: Compact All compacts every script like Compact Script; Unpack All unpacks every block
    B.ContextMenu.wsCollapseOption = function (topBlocks) {
        const blocks = topBlocks.flatMap(top => (top.outputConnection ? [top] : chainOf(top)))
            .filter(b => !b.isCollapsed() && b.pmCanCollapse_());
        return {enabled: blocks.length > 0, text: MSG.compactAll, callback: () => compactBlocks(blocks)};
    };
    B.ContextMenu.wsExpandOption = function (topBlocks) {
        const blocks = topBlocks.flatMap(top => top.getDescendants(false).filter(b => b.isCollapsed()));
        return {enabled: blocks.length > 0, text: MSG.unpackAll, callback: () => unpackBlocks(blocks)};
    };

    // clicks: Ctrl (Cmd) + click compacts or unpacks the whole script; a double click unpacks a compacted
    // block (its single click still runs the script, a moment later)
    let pending = null;
    const originalBlockClick = B.Gesture.prototype.doBlockClick_;
    B.Gesture.prototype.doBlockClick_ = function () {
        const block = this.startBlock_;
        const e = this.mostRecentEvent_;
        if (this.flyout_ || !block || block.workspace.options.readOnly ||
            B.WidgetDiv.isVisible() || B.DropDownDiv.isVisible()) return originalBlockClick.call(this);
        if (e && (e.ctrlKey || e.metaKey)) {
            toggleScript(block);
            this.bringBlockToFront_();
            B.Events.setGroup(false);
            return;
        }
        if (!block.isCollapsed()) return originalBlockClick.call(this);
        if (pending && pending.block === block) {
            clearTimeout(pending.timer);
            pending = null;
            unpackHovered(block);
        } else {
            if (pending) clearTimeout(pending.timer);
            const root = block.getRootBlock();
            pending = {block,
                timer: setTimeout(() => {
                    pending = null;
                    if (!block.workspace) return;
                    B.Events.fire(new B.Events.Ui(block, 'click', undefined, undefined));
                    B.Events.fire(new B.Events.Ui(root, 'stackclick', undefined, undefined));
                }, DOUBLE_CLICK_MS)};
        }
        this.bringBlockToFront_();
        B.Events.setGroup(false);
    };

    // Alt+C: compact or unpack the selected block; Alt+Shift+C: compact or unpack its whole script
    document.addEventListener('keydown', e => {
        if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== 'KeyC') return;
        const target = e.target;
        if (target && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName))) return;
        const block = B.selected;
        if (!block || block.isInFlyout || !block.workspace || block.workspace.options.readOnly ||
            !block.workspace.options.collapse) return;
        e.preventDefault();
        if (e.shiftKey) toggleScript(block);
        else toggleBlock(block);
    });
}

// a collapsed summary follows what it shows: renames, changed fields and blocks moved in or out of it (a merged
// block's summary is drawn by its head)
export const attachCollapseUpdates = (ScratchBlocks, workspace) => {
    const B = ScratchBlocks;
    const dirty = new Set();
    let frame = 0;
    const flush = () => {
        frame = 0;
        const list = [...dirty];
        dirty.clear();
        const heads = new Set(list.filter(b => b.workspace && b.isCollapsed()).map(headOf));
        for (const block of heads) if (block.workspace && block.rendered && folded(block)) block.render();
    };
    const markFrom = block => {
        for (let a = block, b; a && (b = a.getParent()); a = b) {
            if (b.isCollapsed() && b.getNextBlock() !== a) dirty.add(b);
        }
    };
    workspace.addChangeListener(e => {
        if (workspace.isClearing) return;
        if (e.type === B.Events.VAR_RENAME) {
            for (const block of workspace.getAllBlocks(false)) if (block.isCollapsed()) dirty.add(block);
        } else if (e.type === B.Events.BLOCK_CHANGE || e.type === B.Events.BLOCK_MOVE ||
            e.type === B.Events.BLOCK_CREATE) {
            markFrom(workspace.getBlockById(e.blockId));
            if (e.oldParentId) {
                const old = workspace.getBlockById(e.oldParentId);
                if (old && old.isCollapsed()) dirty.add(old);
                markFrom(old);
            }
        } else {
            return;
        }
        if (dirty.size && !frame) frame = requestAnimationFrame(flush);
    });
};
