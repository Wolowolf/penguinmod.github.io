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

const sub = (text, re, to) => (re.test(text) ? text.replace(re, to) : undefined);

// menus where top/bottom/left/right mean a place on the stage, screen or picture
const PLACE_MENUS = new Set([
    'motion_move_sprite_to_scene_side',
    'toastnotifs_menu_positions', 'toastnotifs_showToastNew', 'toastnotifs_showImageToast',
    'MouseCursor_menu_imagePositions',
    'cubesterWindowControls_menu_MOVE', 'cubesterWindowControls_moveToPresets',
    'dogeiscutResolution_menu_stageEdgeMenu', 'dogeiscutResolution_stageEdgePositionX', 'dogeiscutResolution_stageEdgePositionY'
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
    }
];
