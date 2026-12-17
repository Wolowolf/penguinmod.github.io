// The words/symbols dictionary of the "Block wording" app setting (section 428).
// One entry per concept: the word shown in "words" mode and the symbol shown in "symbols" mode.
// The conventions behind it (and what new blocks must follow) are in docs/BLOCK-WORDING.md of the
// desktop app repo. A later "custom" mode only needs a per-concept choice: see `choiceFor` in userscript.js.
//
// Rules work on English block text only: in other languages the texts do not match and stay as translated.
// Each rule looks at one piece of a block: a text label, a menu item or a picture.
//   label(text, ctx)  -> new text or undefined   (ctx.afterValue: the label directly follows an input)
//   option(text, ctx) -> new text or undefined   (a menu item; ctx.type is the block type)
//   image(src)        -> word or undefined       (a picture shown as a word in "words" mode)
// A concept can also show a picture (an icon from ICONS, drawn in the ink of the text it replaces):
//   icon: {name, label: regex or (ctx => regex), option: regex, value: regex}
// "label" marks the words of a block text the icon replaces (one text can hold several icons); "option" the
// words at the start of a menu item whose value matches "value" (so a sprite or costume named "random…" keeps
// its name). The words stay the text of the block (search, other languages, words mode).

const sub = (text, re, to) => (re.test(text) ? text.replace(re, to) : undefined);

// menus where top/bottom/left/right mean a place on the stage, screen or picture
const PLACE_MENUS = new Set([
    'motion_move_sprite_to_scene_side',
    'toastnotifs_menu_positions', 'toastnotifs_showToastNew', 'toastnotifs_showImageToast',
    'MouseCursor_menu_imagePositions',
    'cubesterWindowControls_menu_MOVE', 'cubesterWindowControls_moveToPresets'
]);
const PLACES = [
    // longest first: "top left" before "top"
    [/^(top[ -]left)\b/, '↖'], [/^(top[ -]right)\b/, '↗'], [/^(bottom[ -]left)\b/, '↙'], [/^(bottom[ -]right)\b/, '↘'],
    [/^(top|top-center)\b(?!-)/, '↑'], [/^(bottom|bottom-center)\b(?!-)/, '↓'],
    [/^(left|center-left)\b(?!-)/, '←'], [/^(right|center-right)\b(?!-)/, '→']
];
const KEYS = {'space': '␣', 'up arrow': '↑', 'down arrow': '↓', 'right arrow': '→', 'left arrow': '←'};
const ROTATION_STYLES = {'left-right': '↔', 'up-down': '↕', 'all around': '↻', 'don\'t rotate': '⊘'};
const bitsSide = text => sub(text, /^rotate bits (right|left)$/, (m, side) => `rotate bits ${side === 'right' ? '→' : '←'}`);

// Pictures: 16 x 16 grid, plain filled shapes (no lines, no curves), drawn in the ink of the text they replace.
// Several paths of one icon are drawn on top of each other; holes come from the even-odd rule.
export const ICONS = {
    microphone: ['M6 1h4v7H6z', 'M3 6h2v3h6V6h2v5H9v2h3v2H4v-2h3v-2H3z'],
    speaker: ['M1 5h3l4-4v14l-4-4H1z', 'M10 5h2v6h-2zM13 2h2v12h-2z'],
    eye: ['M0 8l5-5h6l5 5-5 5H5zM3 8l3 3h4l3-3-3-3H6zM6 6h4v4H6z'],
    eyeCrossed: ['M0 8l5-5h6l5 5-5 5H5zM3 8l3 3h4l3-3-3-3H6zM6 6h4v4H6z', 'M1 13.6L13.6 1 15 2.4 2.4 15z'],
    bin: ['M2 3h12v2H2zM6 1h4v2H6z', 'M3 6h10v9H3zM5 8v5h2V8zM9 8v5h2V8z'],
    dice: ['M1 1h14v14H1zM3 3v3h3V3zM10 3v3h3V3zM6.5 6.5v3h3v-3zM3 10v3h3v-3zM10 10v3h3v-3z'],
    hourglass: ['M2 1h12v2H2zM2 13h12v2H2zM4 4h8L8 8l4 4H4l4-4z']
};
// blocks whose "show" / "hide" mean showing or hiding a sprite, a variable or a list on the stage
const SHOW_HIDE = /^(looks_(show|hide|changeVisibilityOfSprite(Show|Hide))|data_(show|hide)(variable|list))$/;

export const CONCEPTS = [
    {
        id: 'turn', word: 'right / left', symbol: '↻ ↺',
        image: src => (/rotate-right\.svg/.test(src) ? 'right' : (/rotate-left\.svg/.test(src) ? 'left' : undefined))
    },
    {
        id: 'degrees', word: 'degrees', symbol: '°',
        words: {label: text => sub(text, /^°/, 'degrees')},
        symbols: {label: text => sub(text, /\bdegrees\b/g, '°')}
    },
    {
        id: 'seconds', word: 'seconds', symbol: 's',
        symbols: {
            label: (text, ctx) => (ctx.afterValue ? sub(text, /^seconds\b/, 's') : sub(text, /\(seconds\)/g, '(s)'))
        }
    },
    {
        id: 'milliseconds', word: 'milliseconds', symbol: 'ms',
        words: {label: (text, ctx) => (ctx.afterValue ? sub(text, /^ms\b/, 'milliseconds') : sub(text, /\(ms\)/g, '(milliseconds)'))},
        symbols: {label: (text, ctx) => (ctx.afterValue ? sub(text, /^milliseconds\b/, 'ms') : undefined)}
    },
    {
        id: 'number', word: 'number', symbol: '#',
        words: {
            label: text => sub(text, /(^|\s)#(?=\s|$)/g, '$1number'),
            option: text => sub(text, /(^|\s)#(?=\s|$)/g, '$1number')
        },
        symbols: {
            label: text => sub(text, /\bnumber of\b/g, '# of'),
            option: (text, ctx) => (text === 'number' && /^looks_(costume|backdrop)numbername$/.test(ctx.type) ? '#' : undefined)
        }
    },
    {
        id: 'keys', word: 'space / up arrow …', symbol: '␣ ↑ ↓ → ←',
        symbols: {option: text => KEYS[text]}
    },
    {
        id: 'places', word: 'top left / top …', symbol: '↖ ↑ ↗ ← → ↙ ↓ ↘',
        symbols: {
            option: (text, ctx) => {
                if (!PLACE_MENUS.has(ctx.type)) return;
                for (const [re, symbol] of PLACES) if (re.test(text)) return text.replace(re, symbol);
            }
        }
    },
    {
        id: 'rotationStyle', word: 'left-right / up-down / all around / don\'t rotate', symbol: '↔ ↕ ↻ ⊘',
        symbols: {option: (text, ctx) => (ctx.type === 'motion_setrotationstyle' ? ROTATION_STYLES[text] : undefined)}
    },
    {
        id: 'sides', word: 'rotate bits right / left', symbol: 'rotate bits → / ←',
        symbols: {label: bitsSide, option: bitsSide}
    },
    {
        id: 'forever', word: 'forever', symbol: '∞',
        words: {option: text => (text === '∞' ? 'infinity' : undefined)},
        symbols: {label: (text, ctx) => (ctx.type === 'control_forever' && text === 'forever' ? '∞' : undefined)}
    },
    {
        id: 'squareRoot', word: 'sqrt', symbol: '√',
        symbols: {option: text => (text === 'sqrt' ? '√' : undefined)}
    },
    {
        id: 'exactlyEqual', word: 'exactly =', symbol: '≡',
        words: {label: text => sub(text, /^(===|exactly equals)/, 'exactly ='), option: text => (text === '===' ? 'exactly =' : undefined)},
        symbols: {label: text => sub(text, /^(===|exactly equals)/, '≡'), option: text => (text === '===' ? '≡' : undefined)}
    },
    {
        id: 'perpendicular', word: 'perpendicular to', symbol: '⊥',
        words: {label: text => sub(text, /^⊥/, 'perpendicular to')}
    },
    {
        id: 'unsignedShift', word: 'unsigned shift', symbol: '>>>',
        words: {label: text => sub(text, /^>>>$/, 'unsigned shift'), option: text => (text === '>>>' ? 'unsigned shift' : undefined)}
    },
    {
        id: 'and', word: 'and', symbol: '&',
        words: {label: text => sub(text, / & /g, ' and '), option: text => sub(text, / & /g, ' and '), heading: text => sub(text, / & /g, ' and ')}
    },
    {
        id: 'orElse', word: 'or else / if empty', symbol: '|| ??',
        words: {option: text => ({'||': 'or else', '??': 'if empty'}[text])}
    },
    // pictures (symbols mode only); "volume heard" before "volume": the first concept wins a tie
    {id: 'volumeHeard', word: 'volume heard', symbol: 'microphone', icon: {name: 'microphone', label: /\bvolume heard\b/, option: /^volume heard$/, value: /^LOUDNESS$/}},
    {id: 'sound', word: 'sound / volume', symbol: 'speaker', icon: {name: 'speaker', label: /\b(sounds?|volume)\b/}},
    {id: 'show', word: 'show / shown?', symbol: 'eye', icon: {name: 'eye', label: ctx => (SHOW_HIDE.test(ctx.type) ? /^show\b/ : /\bshown(?=\?)/)}},
    {id: 'hide', word: 'hide', symbol: 'crossed eye', icon: {name: 'eyeCrossed', label: ctx => (SHOW_HIDE.test(ctx.type) ? /^hide\b/ : undefined)}},
    {id: 'delete', word: 'delete', symbol: 'bin', icon: {name: 'bin', label: /\bdelete\b/}},
    {id: 'random', word: 'pick random / random', symbol: 'dice', icon: {name: 'dice', label: /\b(pick )?random\b/, option: /^random\b/, value: /^_random_$/}},
    {id: 'wait', word: 'wait', symbol: 'hourglass', icon: {name: 'hourglass', label: /\bwait\b/}}
];

// shared by the setting and by compacted blocks (section 446), which always show the symbols of labels
export const isEnglish = locale => /^en(-|$)/.test(locale || 'en');
export const applyRules = (list, text, ctx) => {
    for (const rule of list) {
        const changed = rule(text, ctx);
        if (typeof changed === 'string') text = changed;
    }
    return text;
};
export const SYMBOL_LABEL_RULES = CONCEPTS.filter(c => c.symbols && c.symbols.label).map(c => c.symbols.label);
