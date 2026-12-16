// Desktop fork (section 446): what a collapsed block shows and the ways to fold code.
// A collapsed block shows, in its own shape, the summary of itself and of everything inside it; a compacted script
// is the first block of a stack (or of a C mouth) collapsed with every block under it, drawn as one rectangle.
// Both use the same rules: black background, each block's words in its colour, typed values in white (the ink of
// the black background), C mouths as " ⟦ … ⟧ " in the C block's colour (zebra stripes followed), reporters in
// ( ) round, [ ] square, ⟨ ⟩ boolean, a hat followed by ":", blocks one after another wrapped at a width set by
// dragging the right edge; one block's summary never breaks over two lines (the width snaps to whole summaries).
// Pictures stay pictures (their hidden word is kept for search only). Read-only: double-click, a click on the
// right edge, Ctrl+click or Alt+C expand it again. Hovering a block's summary underlines it, lights its brackets
// and shows it as a tooltip. Saved per block as pmFold {script, width, label} (VM), with the label as a tab.

const SVG_NS = 'http://www.w3.org/2000/svg';
const BACKGROUND = '#000000'; // fixed on purpose: the user's choice
const VALUE = '#ffffff'; // typed values and pictures: the ink of the black background
const DIM = '#9a9a9a'; // "?", the dot between blocks: 7:1 on black
const LINE_HEIGHT = 20; // block units
const PICTURE_SIZE = 16; // a picture's height, like the block text
const HANDLE_WIDTH = 12; // the right edge strip that resizes (drag) or expands (click), block units
const DEFAULT_WIDTH = 360;
const LABEL_FONT = 10; // px, the label tab's text
const LABEL_HEIGHT = 14;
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
    'bin': '🗑',
    'dice': '🎲',
    'hourglass': '⌛'
};

const svg = (name, attrs, parent) => {
    const el = document.createElementNS(SVG_NS, name);
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(el);
    return el;
};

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

export default function patchCollapse (ScratchBlocks) {
    const B = ScratchBlocks;
    if (!B.BlockSvg || B.BlockSvg.pmCollapsePlus) return;
    B.BlockSvg.pmCollapsePlus = true;

    B.Msg.COLLAPSE_BLOCK = 'Collapse Block';
    B.Msg.EXPAND_BLOCK = 'Expand Block';
    const MSG = {
        compactScript: 'Compact Script',
        compactInside: 'Compact Inside',
        expandScript: 'Expand Script',
        expandInside: 'Expand Inside',
        label: 'Label…',
        labelPrompt: 'Label shown above the collapsed blocks (leave empty to remove it):',
        labelTitle: 'Label',
        copyText: 'Copy as Text'
    };

    const foldOf = block => block.pmFold_ || {};
    const isHat = block => !block.previousConnection && !block.outputConnection;
    const isArgument = block => B.scratchBlocksUtils.isShadowArgumentReporter(block);
    const chainOf = first => {
        const list = [];
        for (let b = first; b; b = b.getNextBlock()) list.push(b);
        return list;
    };

    // ---- saved state (pmFold_), one undo step with the collapse itself ----
    const setFold = (block, fold) => {
        const old = block.pmFold_ ? JSON.stringify(block.pmFold_) : null;
        const clean = fold && (fold.script || fold.width || fold.label) ? {
            ...(fold.script ? {script: true} : {}),
            ...(fold.width ? {width: Math.round(fold.width)} : {}),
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
    // piece: {text | picture | swatch, colour, owner (block the piece belongs to), tight (no space before), bracket}
    const shownInput = (block, input) => (block.isCollapsed() ?
        !(block.pmHiddenBefore_ && block.pmHiddenBefore_.has(input)) : input.isVisible());
    const shownField = (block, field) => (block.isCollapsed() ?
        !(block.pmHiddenBefore_ && block.pmHiddenBefore_.has(field)) : field.isVisible());
    const pictureName = src => {
        const match = /([a-z-]+)\.svg$/i.exec(src || '');
        return match ? match[1] : '';
    };
    const fieldPieces = (field, owner, out, afterMouth) => {
        if ((B.FieldExpandable && field instanceof B.FieldExpandable) ||
            (B.FieldVerticalSeparator && field instanceof B.FieldVerticalSeparator)) return;
        const words = onBlack(owner.getColour());
        if (field instanceof B.FieldImage) {
            if (afterMouth) return; // the loop arrow under a C mouth
            const size = field.size_ || {width: PICTURE_SIZE, height: PICTURE_SIZE};
            out.push({picture: {src: field.src_, ratio: size.width / (size.height || 1)},
                plain: PICTURE_TEXT[pictureName(field.src_)] || field.getText() || '',
                owner});
            return;
        }
        // a label drawn as a picture (Block wording): the picture, never its hidden word
        const element = field.textElement_;
        if (field.iconName_ && element && element.tagName.toLowerCase() === 'svg') {
            out.push({picture: {node: element}, plain: PICTURE_TEXT[field.iconName_] || '', owner});
            return;
        }
        if ((B.FieldColourSlider && field instanceof B.FieldColourSlider) ||
            (B.FieldColour && field instanceof B.FieldColour)) {
            out.push({swatch: field.getValue(), plain: field.getValue(), owner});
            return;
        }
        if (field instanceof B.FieldLabel && !field.EDITABLE) {
            const text = field.getText();
            if (text) out.push({text, colour: words, owner});
            return;
        }
        if (B.FieldCheckboxOriginal && field instanceof B.FieldCheckboxOriginal) { // drawn as a tick or a cross
            out.push({text: String(field.getValue()).toUpperCase() === 'TRUE' ? '✓' : '✗', colour: VALUE, owner});
            return;
        }
        if (field instanceof B.FieldDropdown && !field.getValue()) {
            out.push({text: '?', colour: DIM, owner});
            return;
        }
        const text = field.getText();
        out.push({text: text === '' ? '""' : text, colour: VALUE, owner});
    };
    const shapeBrackets = block => {
        if (isArgument(block)) return BRACKETS.round;
        const shape = block.getOutputShape();
        if (shape === B.OUTPUT_SHAPE_HEXAGONAL) return BRACKETS.hexagon;
        if (shape === B.OUTPUT_SHAPE_SQUARE) return BRACKETS.square;
        return BRACKETS.round;
    };
    const flatten = (node, out) => {
        node.parts.forEach((part, i) => {
            out.push(...part);
            if (i < node.mouths.length) {
                const colour = onBlack(node.block.getColour());
                out.push({text: BRACKETS.mouth[0], colour, owner: node.block, bracket: true});
                node.mouths[i].forEach((inner, j) => {
                    if (j && !isHat(node.mouths[i][j - 1].block)) out.push({sep: true, owner: null});
                    flatten(inner, out);
                });
                out.push({text: BRACKETS.mouth[1], colour, owner: node.block, bracket: true});
            }
        });
        return out;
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
                    part.push({text: '?', colour: DIM, owner});
                } else if (target.isShadow() && !isArgument(target)) {
                    part.push(...flatten(tree(target, owner), []));
                } else {
                    const [open, close] = shapeBrackets(target);
                    const colour = onBlack(target.getColour());
                    const inner = flatten(tree(target, target), []);
                    if (inner.length) inner[0].tight = true;
                    part.push({text: open, colour, owner: target, bracket: true},
                        ...inner, {text: close, colour, owner: target, bracket: true, tight: true});
                }
            }
        }
        return node;
    };

    // ---- units: what can start a line. A block's own summary is one unit; "⟧" sticks to the unit before it ----
    const unitsOf = (node, out, sep) => {
        const colour = onBlack(node.block.getColour());
        const open = {text: BRACKETS.mouth[0], colour, owner: node.block, bracket: true};
        const close = {text: BRACKETS.mouth[1], colour, owner: node.block, bracket: true};
        out.push({pieces: [...node.parts[0], ...(node.mouths.length ? [open] : [])], sep});
        node.mouths.forEach((mouth, i) => {
            chainUnits(mouth, out);
            const after = node.parts[i + 1];
            const more = i + 1 < node.mouths.length;
            out.push({pieces: [close], glue: true});
            if (after.length) out.push({pieces: [...after, ...(more ? [{...open}] : [])]});
            else if (more) out.push({pieces: [{...open}], glue: true});
        });
    };
    const chainUnits = (nodes, out) => {
        nodes.forEach((node, i) => {
            const start = out.length;
            unitsOf(node, out, i > 0 && !isHat(nodes[i - 1].block));
            if (isHat(node.block) && i + 1 < nodes.length) {
                out[start].pieces.push({text: ':',
                    colour: onBlack(node.block.getColour()),
                    owner: node.block,
                    tight: true});
            }
        });
        return out;
    };
    const summaryUnits = block => (foldOf(block).script ?
        chainUnits(chainOf(block).map(b => tree(b, b)), []) : chainUnits([tree(block, block)], []));

    // ---- plain text (tooltips, Copy as Text) ----
    const plain = pieces => {
        let text = '';
        for (const p of pieces) {
            const t = p.sep ? '·' : (p.text !== undefined ? p.text : (p.plain || ''));
            if (!t) continue;
            text += (text && !p.tight ? ' ' : '') + t;
        }
        return text;
    };
    const textLines = (nodes, indent, lines) => {
        nodes.forEach((node, i) => {
            const hat = isHat(node.block) && i + 1 < nodes.length;
            lines.push(indent + plain(node.parts[0]) + (node.mouths.length ? ` ${BRACKETS.mouth[0]}` : '') +
                (hat ? ':' : ''));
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
        this.fieldGroup_.addEventListener('mouseover', e => this.hover_(e.target));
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
        const probe = svg('text', {class: 'blocklyText'}, group);
        const font = fontOf(probe);
        group.removeChild(probe);
        const space = measure(' ', font);
        const dot = measure('·', font);
        const units = summaryUnits(block);
        // piece and unit widths
        for (const unit of units) {
            unit.pieces = unit.pieces.map(p => ({...p})); // a bracket piece can be shared: each place gets its own
            unit.width = 0;
            unit.pieces.forEach((p, i) => {
                if (p.picture) p.width = PICTURE_SIZE * (p.picture.ratio || 1);
                else if (p.swatch) p.width = PICTURE_SIZE * 0.75;
                else p.width = measure(p.text, font);
                p.gap = i && !p.tight ? space : 0;
                unit.width += p.gap + p.width;
            });
        }
        // groups: a unit with the "⟧" units glued after it, never split
        const groups = [];
        for (const unit of units) {
            const last = groups[groups.length - 1];
            if (unit.glue && last) {
                last.units.push(unit);
                last.width += space + unit.width;
            } else {
                groups.push({units: [unit], width: unit.width, sep: unit.sep});
            }
        }
        const widest = groups.reduce((m, g) => Math.max(m, g.width), 0);
        const limit = Math.max(foldOf(block).width || DEFAULT_WIDTH, widest);
        this.pmMinWidth_ = widest;
        // lines
        const lines = [[]];
        let x = 0;
        let width = 0;
        for (const g of groups) {
            const gap = x ? (g.sep ? space + dot + space : space) : 0;
            if (x && x + gap + g.width > limit) {
                lines.push([]);
                x = 0;
            }
            const line = lines[lines.length - 1];
            if (x && g.sep) line.push({sep: true, x: x + space, width: dot});
            x += x ? (g.sep ? space + dot + space : space) : 0;
            g.units.forEach((unit, i) => {
                if (i) x += space;
                for (const p of unit.pieces) {
                    x += p.gap;
                    p.x = x;
                    line.push(p);
                    x += p.width;
                }
            });
            width = Math.max(width, x);
        }
        // drawing: one text per line, pictures beside it
        const pieces = [];
        lines.forEach((line, row) => {
            const mid = (row * LINE_HEIGHT) + (LINE_HEIGHT / 2);
            const text = svg('text', {'class': 'blocklyText', 'y': mid, 'dominant-baseline': 'central'}, group);
            for (const p of line) {
                p.row = row;
                if (p.sep) {
                    const t = svg('tspan', {x: p.x, style: `fill:${DIM}`}, text);
                    t.textContent = '·';
                    continue;
                }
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
            }
        });
        this.pmPieces_ = pieces;
        this.pmTitle_ = svg('title', {}, group);
        this.pmMarks_ = svg('g', {}, group);
        this.text_ = plain(units.flatMap(u => (u.sep ? [{sep: true}, ...u.pieces] : u.pieces)));
        this.size_.width = Math.max(1, width);
        this.size_.height = lines.length * LINE_HEIGHT;
    };
    // hovering one block's summary: underline it (with what is inside it), light its brackets, tooltip
    FoldField.prototype.hover_ = function (target) {
        const pieces = this.pmPieces_ || [];
        const marks = this.pmMarks_;
        if (!marks) return;
        while (marks.firstChild) marks.removeChild(marks.firstChild);
        for (const p of pieces) if (p.bracket && p.lit) {
            p.el.style.fill = p.colour;
            p.lit = false;
        }
        const hit = target && pieces.find(p => p.el === target || (p.el && p.el.contains && p.el.contains(target)));
        const owner = hit && hit.owner;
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
            const y = (row * LINE_HEIGHT) + LINE_HEIGHT - 2;
            svg('line', {'x1': r.from,
                'x2': r.to,
                'y1': y,
                'y2': y,
                'stroke': colour,
                'style': 'stroke-width: var(--pm-hairline, 1px)',
                'vector-effect': 'non-scaling-stroke',
                'shape-rendering': 'crispEdges',
                'pointer-events': 'none'}, marks);
        }
    };
    B.Block.prototype.pmCollapsedField_ = function () {
        return new FoldField();
    };

    // ---- collapsing: remember what was hidden before, show the chain under a compacted block again first ----
    const hideNext = block => {
        const next = block.getNextBlock();
        if (next) next.getSvgRoot().style.display = 'none';
        block.nextConnection.hideAll();
        block.pmHiddenNext_ = true;
    };
    const showNext = block => {
        if (!block.pmHiddenNext_) return;
        block.pmHiddenNext_ = false;
        const next = block.getNextBlock();
        if (next) next.getSvgRoot().style.display = '';
        const list = block.nextConnection.unhideAll();
        if (block.rendered) for (let i = list.length - 1; i >= 0; i--) list[i].render(false);
    };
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
                showNext(this);
                removeOverlay(this);
                // Blockly draws the block while it takes the summary away (collapsed_ still true): no handle,
                // black fill or hidden chain may come back from those drawings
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
    const folded = block => block.collapsed_ && !block.pmExpanding_;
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
    // the modular −/+ menu entries add or remove inputs: not on a collapsed block (its buttons are hidden too)
    const originalExpandable = B.Block.prototype.isExpandable;
    B.Block.prototype.isExpandable = function () {
        return originalExpandable.call(this) && !this.collapsed_;
    };

    // ---- drawing: black fill, rectangle for a compacted script, label tab and right-edge handle ----
    const originalRender = B.BlockSvg.prototype.render;
    B.BlockSvg.prototype.render = function (optBubble) {
        if (folded(this)) {
            refold(this);
            const script = !!foldOf(this).script && !!this.nextConnection;
            if (script) hideNext(this);
            else showNext(this);
            const input = this.getInput('_TEMP_COLLAPSED_INPUT');
            const field = input && input.fieldRow[0];
            if (field) field.size_.width = 0;
        } else {
            showNext(this);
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
        return result;
    };
    const originalUpdateColour = B.BlockSvg.prototype.updateColour;
    B.BlockSvg.prototype.updateColour = function () {
        originalUpdateColour.call(this);
        if (folded(this) && this.svgPath_) this.svgPath_.setAttribute('fill', BACKGROUND);
    };
    const originalRenderDraw = B.BlockSvg.prototype.renderDraw_;
    B.BlockSvg.prototype.renderDraw_ = function (iconWidth, inputRows) {
        originalRenderDraw.call(this, iconWidth, inputRows);
        if (!folded(this) || !foldOf(this).script) return;
        // a rectangle with the notch of a one-row block in its right edge
        const w = this.width;
        const h = this.height;
        const r = B.BlockSvg.CORNER_RADIUS;
        const s = B.BlockSvg.SEP_SPACE_X;
        const n = Math.min(h, B.BlockSvg.MIN_BLOCK_Y) - (2 * r);
        const d = `M 0,0 H ${w} v ${r} l ${-s},${n / 2} l ${s},${n / 2} V ${h} H 0 Z`;
        if (this.svgPath_.getAttribute('d') !== d) {
            this.svgPath_.setAttribute('d', d);
            this.svgPath_.removeAttribute('shape-rendering');
        }
        if (this.stackBar_) this.setStackBar_(this.stackBar_.getAttribute('fill'));
    };
    // a compacted script is as tall as its rectangle; nothing joins under it (blocks dropped into it would vanish)
    const originalHeightWidth = B.BlockSvg.prototype.getHeightWidth;
    B.BlockSvg.prototype.getHeightWidth = function () {
        if (this.pmHiddenNext_) return {height: this.height, width: this.width};
        return originalHeightWidth.call(this);
    };
    const originalLast = B.Block.prototype.lastConnectionInStack;
    B.Block.prototype.lastConnectionInStack = function () {
        for (let b = this; b; b = b.getNextBlock()) if (b.pmHiddenNext_) return null;
        return originalLast.call(this);
    };

    const removeOverlay = block => {
        if (block.pmHandle_) block.pmHandle_.remove();
        if (block.pmLabel_) block.pmLabel_.remove();
        block.pmHandle_ = null;
        block.pmLabel_ = null;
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
        const label = foldOf(block).label;
        if (!label) {
            if (block.pmLabel_) block.pmLabel_.remove();
            block.pmLabel_ = null;
            return;
        }
        if (!block.pmLabel_) block.pmLabel_ = svg('g', {'class': 'pmFoldLabel', 'pointer-events': 'none'});
        const tab = block.pmLabel_;
        while (tab.firstChild) tab.removeChild(tab.firstChild);
        const font = `500 ${LABEL_FONT}px ${(fontOf(null).split('px ')[1]) || 'sans-serif'}`;
        const w = measure(label, font) + 8;
        svg('rect', {x: 0, y: -LABEL_HEIGHT, width: w, height: LABEL_HEIGHT, fill: BACKGROUND}, tab);
        const t = svg('text', {'x': 4,
            'y': -LABEL_HEIGHT / 2,
            'dominant-baseline': 'central',
            'style': `fill:${VALUE};font:${font}`}, tab);
        t.textContent = label;
        root.appendChild(tab);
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
                block.pmFold_ = before.width || before.script || before.label ? before : undefined;
                setFold(block, {...before, width});
                block.render();
            };
            // on the window: drawing the block again moves the handle, which would end a pointer capture
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
        });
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
    const startWidth = (block, whole) => {
        const fold = foldOf(block);
        if (fold.width) return fold.width;
        const w = whole ? block.getHeightWidth().width : block.width;
        return Math.max(120, w - (2 * B.BlockSvg.SEP_SPACE_X));
    };
    const collapseBlock = block => group(() => {
        setFold(block, {...foldOf(block), script: false, width: startWidth(block, false)});
        if (block.isCollapsed()) block.render();
        else block.setCollapsed(true);
    });
    const compactChain = first => group(() => {
        if (!first.nextConnection) return collapseBlock(first);
        setFold(first, {...foldOf(first), script: true, width: startWidth(first, true)});
        if (first.isCollapsed()) first.render();
        else first.setCollapsed(true);
    });
    const expand = block => group(() => block.setCollapsed(false));
    const mouthsOf = block => block.inputList
        .filter(input => input.type === B.NEXT_STATEMENT && input.connection && input.connection.targetBlock())
        .map(input => input.connection.targetBlock());
    const toggleScript = block => {
        const root = block.getRootBlock();
        if (root.outputConnection) {
            if (root.isCollapsed()) expand(root);
            else if (root.pmCanCollapse_()) collapseBlock(root);
            return;
        }
        if (root.isCollapsed()) expand(root);
        else compactChain(root);
    };
    const toggleBlock = block => {
        if (block.isCollapsed()) expand(block);
        else if (block.pmCanCollapse_()) collapseBlock(block);
    };
    // search results, go to definition, jumps: open what hides the block
    B.pmRevealBlock = block => {
        if (!block || block.isInFlyout) return;
        const closed = [];
        for (let a = block, b; (b = a.getParent()); a = b) {
            if (b.isCollapsed() && (b.getNextBlock() !== a || foldOf(b).script)) closed.push(b);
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
        if (block.isCollapsed()) {
            const inMouth = !!block.getParent() && block.getParent().getNextBlock() !== block;
            options.push({enabled: true,
                text: foldOf(block).script ? (inMouth ? MSG.expandInside : MSG.expandScript) : B.Msg.EXPAND_BLOCK,
                callback: () => expand(block)});
            options.push({enabled: true,
                text: MSG.label,
                callback: () => {
                    B.prompt(MSG.labelPrompt, foldOf(block).label || '', value => {
                        if (value === null || value === undefined) return;
                        group(() => setFold(block, {...foldOf(block), label: String(value).trim()}));
                        block.render();
                    }, MSG.labelTitle, B.BROADCAST_MESSAGE_VARIABLE_TYPE);
                }});
        } else {
            if (block.pmCanCollapse_()) {
                options.push({enabled: true, text: B.Msg.COLLAPSE_BLOCK, callback: () => collapseBlock(block)});
            }
            const mouths = mouthsOf(block);
            if (mouths.length) {
                options.push({enabled: true,
                    text: MSG.compactInside,
                    callback: () => group(() => mouths.forEach(compactChain))});
            }
            const root = block.getRootBlock();
            if (!root.outputConnection && root.getNextBlock()) {
                options.push({enabled: true, text: MSG.compactScript, callback: () => compactChain(root)});
            }
        }
        options.push({enabled: true, text: MSG.copyText, callback: () => copyAsText(block)});
    };
    // code area menu: "Collapse Blocks" / "Expand Blocks" as one undo step, widths kept
    B.ContextMenu.pmSetCollapsed_ = function (blocks, collapsed) {
        group(() => blocks.forEach(b => (collapsed ? collapseBlock(b) : b.setCollapsed(false))));
    };

    // clicks: Ctrl (Cmd) + click compacts or expands the whole script; a double click expands a collapsed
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
            expand(block);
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

    // Alt+C: collapse or expand the selected block; Alt+Shift+C: compact or expand its whole script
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

// a collapsed summary follows what it shows: renames, changed fields and blocks moved in or out of it
export const attachCollapseUpdates = (ScratchBlocks, workspace) => {
    const B = ScratchBlocks;
    const dirty = new Set();
    let frame = 0;
    const flush = () => {
        frame = 0;
        const list = [...dirty];
        dirty.clear();
        for (const block of list) if (block.workspace && block.rendered && block.isCollapsed()) block.render();
    };
    const markFrom = block => {
        for (let a = block, b; a && (b = a.getParent()); a = b) {
            if (b.isCollapsed() && (b.getNextBlock() !== a || (b.pmFold_ && b.pmFold_.script))) dirty.add(b);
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
