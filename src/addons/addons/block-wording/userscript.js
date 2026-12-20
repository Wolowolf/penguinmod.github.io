// "Block wording" app setting (section 428): shows the symbols or the words of the concepts in dictionary.js.
// Blocks are changed while they are made (labels, menu items, the turn pictures), so blocks in the palette,
// the code area, search and every extension follow it; the project itself is not changed.
import {CONCEPTS, ICON_SIZE, makeIcon, splitIcons, isEnglish, isOwnText, isFixedMenu, findOptionIcon,
    applyRules as apply} from './dictionary.js';
import paletteRefresher from '../../libraries/common/cs/palette-refresh.js';

export default async function ({addon}) {
    const Blockly = await addon.tab.traps.getBlockly();
    const vm = addon.tab.traps.vm;
    addon.tab.redux.initialize();

    // "words" or "symbols" for a concept. A later custom mode answers per concept here.
    const choiceFor = () => (addon.settings.get('mode') === 'words' ? 'words' : 'symbols');
    let rules;
    const buildRules = () => {
        rules = {label: [], option: [], heading: [], image: [], iconLabel: [], iconOption: []};
        for (const concept of CONCEPTS) {
            const choice = choiceFor(concept.id);
            if (concept.image && choice === 'words') rules.image.push(concept.image);
            if (concept.icon && choice === 'symbols') {
                if (concept.icon.label) rules.iconLabel.push(concept.icon);
                if (concept.icon.option) rules.iconOption.push(concept.icon);
            }
            const own = concept[choice];
            if (!own) continue;
            for (const kind of ['label', 'option', 'heading']) if (own[kind]) rules[kind].push(own[kind]);
        }
    };
    buildRules();
    // the rules match English texts: in other languages blocks keep their translation (no English word mixed in)
    const english = () => isEnglish(Blockly.ScratchMsgs && Blockly.ScratchMsgs.currentLocale_);

    // pictures: on a block they take the class (so the ink) of the text they replace, in a menu the menu item's
    // text colour
    const ICON_GAP = 4; // between a picture and the text right after it in a menu field
    // a label that shows a picture; its text stays the word (search, collapsed blocks, copying)
    function IconLabel (word, name, cls) {
        Blockly.FieldLabel.call(this, word, cls);
        this.iconName_ = name;
    }
    IconLabel.prototype = Object.create(Blockly.FieldLabel.prototype);
    IconLabel.prototype.constructor = IconLabel;
    IconLabel.prototype.init = function () {
        if (this.textElement_) return;
        const svg = makeIcon(this.iconName_);
        svg.setAttribute('class', `blocklyText${this.class_ ? ` ${this.class_}` : ''}`);
        // a label is drawn at its row's centre (its height is 0); the picture is centred there, not on the text's
        // y, which sits FIELD_TOP_PADDING lower because of dominant-baseline middle
        svg.setAttribute('y', -ICON_SIZE / 2);
        if (!this.visible_) svg.style.display = 'none';
        this.textElement_ = svg;
        this.sourceBlock_.getSvgRoot().appendChild(svg);
        svg.tooltip = this.sourceBlock_;
        Blockly.Tooltip.bindMouseEvents(svg);
        this.render_();
    };
    IconLabel.prototype.render_ = function () {
        this.size_.width = ICON_SIZE;
    };
    // the picture at the start or end of a menu item, or null
    const fixedMenu = field => isFixedMenu(field.sourceBlock_ && field.sourceBlock_.type, field.menuGenerator_);
    const optionIcon = (field, text, value) => findOptionIcon(rules.iconOption, text, value, fixedMenu(field),
        field.sourceBlock_ ? field.sourceBlock_.type : '');

    // menu items: getOptions is what both the shown value and the opened menu read
    const originalGetOptions = Blockly.FieldDropdown.prototype.getOptions;
    Blockly.FieldDropdown.prototype.pmSourceOptions_ = originalGetOptions; // read by compacted blocks (lib/pm-collapse.js)
    Blockly.FieldDropdown.prototype.getOptions = function () {
        const options = originalGetOptions.call(this);
        // a menu made by a function lists the user's own names (sprites, variables…): never replaced
        if (!rules.option.length || !english() || !fixedMenu(this)) return options;
        const ctx = {type: this.sourceBlock_ ? this.sourceBlock_.type : ''};
        let copy = null;
        for (let i = 0; i < options.length; i++) {
            const text = options[i][0];
            if (typeof text !== 'string') continue;
            const changed = apply(rules.option, text, ctx);
            if (changed !== text) {
                if (!copy) copy = options.slice();
                copy[i] = [changed, options[i][1]];
            }
        }
        return copy || options;
    };

    // menu fields whose item starts or ends with a picture: the picture beside the rest of the text
    const fieldRender = Blockly.FieldDropdown.prototype.render_;
    const fieldUpdateWidth = Blockly.FieldDropdown.prototype.updateWidth;
    Blockly.FieldDropdown.prototype.render_ = function () {
        const found = this.visible_ && this.textElement_ && !this.imageJson_ && rules.iconOption.length && english() &&
            !(this instanceof Blockly.FieldVariable) && optionIcon(this, this.text_, this.value_);
        if (!found) {
            if (this.pmIcon_) {
                this.pmIcon_.remove();
                this.pmIcon_ = null;
            }
            return fieldRender.call(this);
        }
        const text = this.text_;
        this.text_ = found.rest;
        this.pmShift_ = ICON_SIZE + (found.rest ? ICON_GAP : 0);
        try {
            fieldRender.call(this);
        } finally {
            this.text_ = text;
        }
        const shift = this.pmShift_;
        this.pmShift_ = 0;
        const textElement = this.textElement_;
        const textWidth = found.rest ? Blockly.Field.getCachedWidth(textElement) : 0;
        if (!found.rest) textElement.textContent = '';
        const x = parseFloat(textElement.getAttribute('x')) + ((found.after ? -shift : shift) / 2);
        textElement.setAttribute('x', x);
        if (!this.pmIcon_ || this.pmIcon_.pmName !== found.name) {
            if (this.pmIcon_) this.pmIcon_.remove();
            this.pmIcon_ = makeIcon(found.name);
            this.pmIcon_.pmName = found.name;
        }
        // before the text in the drawing order: above the menu's box, which init adds after the first drawing
        if (this.pmIcon_.nextSibling !== textElement) textElement.parentNode.insertBefore(this.pmIcon_, textElement);
        this.pmIcon_.setAttribute('class', textElement.getAttribute('class'));
        this.pmIcon_.style.fill = textElement.style.fill;
        this.pmIcon_.setAttribute('x', found.after ? x + (textWidth / 2) + ICON_GAP : x - (textWidth / 2) - shift);
        // centred on the menu's box: the text's y is the box centre plus FIELD_TOP_PADDING (dominant-baseline middle)
        this.pmIcon_.setAttribute('y', parseFloat(textElement.getAttribute('y')) -
            Blockly.BlockSvg.FIELD_TOP_PADDING - (ICON_SIZE / 2));
    };
    Blockly.FieldDropdown.prototype.updateWidth = function () {
        if (!this.pmShift_) return fieldUpdateWidth.call(this);
        // Field.updateWidth with the picture beside the text
        let width = this.pmShift_ + (this.text_ ? Blockly.Field.getCachedWidth(this.textElement_) : 0);
        if (this.EDITABLE) width += Blockly.BlockSvg.EDITABLE_FIELD_PADDING;
        this.arrowWidth_ = 0;
        if (this.positionArrow) {
            this.arrowWidth_ = this.positionArrow(width);
            width += this.arrowWidth_;
        }
        if (this.box_) width += 2 * Blockly.BlockSvg.BOX_FIELD_PADDING;
        this.size_.width = width;
    };
    // the opened menu: same pictures, in the item's text colour
    const showEditor = Blockly.FieldDropdown.prototype.showEditor_;
    Blockly.FieldDropdown.prototype.showEditor_ = function () {
        showEditor.call(this);
        if (!rules.iconOption.length || !english() || this instanceof Blockly.FieldVariable) return;
        const options = this.getOptions();
        const items = Blockly.DropDownDiv.getContentDiv().querySelectorAll('.goog-menuitem-content');
        if (items.length !== options.length) return;
        items.forEach((content, index) => {
            const found = optionIcon(this, options[index][0], options[index][1]);
            if (!found) return;
            const svg = makeIcon(found.name);
            svg.setAttribute('width', '1em');
            svg.setAttribute('height', '1em');
            svg.setAttribute('fill', 'currentColor');
            svg.style.verticalAlign = '-0.125em';
            // the item's own text node (the content also holds the check mark)
            const textNode = [...content.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
            if (!textNode) return;
            textNode.data = found.rest && (found.after ? `${found.rest} ` : ` ${found.rest}`);
            content.insertBefore(svg, found.after ? textNode.nextSibling : textNode);
        });
    };

    // labels and pictures, once per block, just before it is drawn the first time
    const originalInitSvg = Blockly.BlockSvg.prototype.initSvg;
    Blockly.BlockSvg.prototype.initSvg = function () {
        if (!this.isInsertionMarker() && english() && !isOwnText(this.type)) {
            const type = this.type;
            let first = true; // no text or value before
            let afterValue = false;
            for (const input of this.inputList) {
                const row = input.fieldRow;
                for (let i = 0; i < row.length; i++) {
                    const field = row[i];
                    if (field instanceof IconLabel) {
                        afterValue = false;
                    } else if (field instanceof Blockly.FieldLabel) {
                        const text = field.getText();
                        const changed = apply(rules.label, text, {type, afterValue});
                        const pieces = splitIcons(rules.iconLabel, changed, {type, first});
                        first = false;
                        if (pieces) {
                            const fields = pieces.map(piece => {
                                const made = piece.name ?
                                    new IconLabel(piece.word, piece.name, field.class_) :
                                    new Blockly.FieldLabel(piece.text, field.class_);
                                if (piece.joined) made.joinPrev_ = true;
                                made.setSourceBlock(this);
                                return made;
                            });
                            fields[0].name = field.name;
                            row.splice(i, 1, ...fields);
                            i += fields.length - 1;
                            field.dispose();
                        } else if (changed !== text) {
                            field.setText(changed);
                            // the text it was made from, for compacted blocks (always in symbols)
                            field.pmSource_ = {text, shown: changed};
                        }
                        afterValue = false;
                    } else if (field instanceof Blockly.FieldImage) {
                        const word = apply(rules.image, field.src_ || '', {type});
                        if (word !== (field.src_ || '')) {
                            const label = new Blockly.FieldLabel(word);
                            label.setSourceBlock(this);
                            label.pmPicture_ = {src: field.src_, size: field.size_}; // for compacted blocks
                            row[i] = label;
                            field.dispose();
                        }
                        afterValue = false;
                    } else if (field instanceof Blockly.FieldDropdown && field.sourceBlock_ &&
                        !(field instanceof Blockly.FieldVariable)) {
                        // the shown text was worked out before the block was known: work it out again, as
                        // FieldDropdown.setValue does but without setting the value (no change event, no
                        // onchange of the block: control_expandableSwitch drew itself again from it, endlessly)
                        const value = field.getValue();
                        for (const [shown, optionValue] of field.getOptions()) {
                            // eslint-disable-next-line eqeqeq
                            if (optionValue != value) continue;
                            field.imageJson_ = typeof shown === 'object' ? shown : null;
                            field.text_ = typeof shown === 'object' ? shown.alt : shown;
                            break;
                        }
                        afterValue = true;
                        first = false;
                    } else {
                        afterValue = true; // number, text and other value fields
                        first = false;
                    }
                }
                if (input.connection) {
                    afterValue = true;
                    first = false;
                }
            }
        }
        return originalInitSvg.call(this);
    };

    // headings (labels) and category names in the block palette
    const originalUpdateToolbox = Blockly.WorkspaceSvg.prototype.updateToolbox;
    Blockly.WorkspaceSvg.prototype.updateToolbox = function (tree) {
        if (this.isFlyout || !tree || !rules.heading.length || !english()) return originalUpdateToolbox.call(this, tree);
        const dom = typeof tree === 'string' ? Blockly.Xml.textToDom(tree) : tree.cloneNode(true);
        // headings and category names (shown in the category list and as the palette's section titles)
        for (const [selector, attribute] of [['label', 'text'], ['category', 'name']]) {
            for (const element of dom.querySelectorAll(selector)) {
                const text = element.getAttribute(attribute) || '';
                const changed = apply(rules.heading, text, {});
                if (changed !== text) element.setAttribute(attribute, changed);
            }
        }
        return originalUpdateToolbox.call(this, dom);
    };

    // redraw the palette and the code area with the new wording
    const refresh = paletteRefresher(addon, Blockly, workspace => {
        if (workspace.getTopBlocks(false).length) vm.emitWorkspaceUpdate();
    });
    addon.settings.addEventListener('change', () => {
        buildRules();
        refresh();
    });
    refresh();
}
