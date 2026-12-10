// "Block wording" app setting (section 428): shows the symbols or the words of the concepts in dictionary.js.
// Blocks are changed while they are made (labels, menu items, the turn pictures), so blocks in the palette,
// the code area, search and every extension follow it; the project itself is not changed.
import {CONCEPTS} from './dictionary.js';
import paletteRefresher from '../../libraries/common/cs/palette-refresh.js';

export default async function ({addon}) {
    const Blockly = await addon.tab.traps.getBlockly();
    const vm = addon.tab.traps.vm;
    addon.tab.redux.initialize();

    // "words" or "symbols" for a concept. A later custom mode answers per concept here.
    const choiceFor = () => (addon.settings.get('mode') === 'words' ? 'words' : 'symbols');
    let rules;
    const buildRules = () => {
        rules = {label: [], option: [], heading: [], image: []};
        for (const concept of CONCEPTS) {
            const choice = choiceFor(concept.id);
            if (concept.image && choice === 'words') rules.image.push(concept.image);
            const own = concept[choice];
            if (!own) continue;
            for (const kind of ['label', 'option', 'heading']) if (own[kind]) rules[kind].push(own[kind]);
        }
    };
    buildRules();
    // the rules match English texts: in other languages blocks keep their translation (no English word mixed in)
    const english = () => /^en(-|$)/.test((Blockly.ScratchMsgs && Blockly.ScratchMsgs.currentLocale_) || 'en');
    const apply = (list, text, ctx) => {
        for (const rule of list) {
            const changed = rule(text, ctx);
            if (typeof changed === 'string') text = changed;
        }
        return text;
    };

    // menu items: getOptions is what both the shown value and the opened menu read
    const originalGetOptions = Blockly.FieldDropdown.prototype.getOptions;
    Blockly.FieldDropdown.prototype.getOptions = function () {
        const options = originalGetOptions.call(this);
        if (!rules.option.length || !english()) return options;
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

    // labels and pictures, once per block, just before it is drawn the first time
    const originalInitSvg = Blockly.BlockSvg.prototype.initSvg;
    Blockly.BlockSvg.prototype.initSvg = function () {
        if (!this.isInsertionMarker() && english()) {
            const type = this.type;
            let afterValue = false;
            for (const input of this.inputList) {
                const row = input.fieldRow;
                for (let i = 0; i < row.length; i++) {
                    const field = row[i];
                    if (field instanceof Blockly.FieldLabel) {
                        const text = field.getText();
                        const changed = apply(rules.label, text, {type, afterValue});
                        if (changed !== text) field.setText(changed);
                        afterValue = false;
                    } else if (field instanceof Blockly.FieldImage) {
                        const word = apply(rules.image, field.src_ || '', {type});
                        if (word !== (field.src_ || '')) {
                            const label = new Blockly.FieldLabel(word);
                            label.setSourceBlock(this);
                            row[i] = label;
                            field.dispose();
                        }
                        afterValue = false;
                    } else if (field instanceof Blockly.FieldDropdown && field.sourceBlock_) {
                        // the shown text was worked out before the block was known: work it out again
                        const value = field.getValue();
                        const events = Blockly.Events.isEnabled();
                        if (events) Blockly.Events.disable();
                        field.value_ = null;
                        field.setValue(value);
                        if (events) Blockly.Events.enable();
                        afterValue = true;
                    } else {
                        afterValue = true; // number, text and other value fields
                    }
                }
                if (input.connection) afterValue = true;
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
