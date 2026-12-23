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
//   icon: {name, label: regex or (ctx => regex), option: regex, value: regex, fixed: regex, menus: regex}
// "label" marks the words of a block text the icon replaces (one text can hold several icons; ctx.first: the text
// starts the block); "option" the words at the start or end of a menu item. "value" is a reserved menu value
// (_random_), replaced in every menu; "fixed" a value replaced only in menus with a fixed list, so a sprite,
// costume or variable named "width" keeps its name. The words stay the text of the block (search, other
// languages, words mode). "menus" limits the option to these block types.
// "compact" ({label, option}) holds shorter forms only compacted blocks show (section 484), used after "symbols".

const sub = (text, re, to) => (re.test(text) ? text.replace(re, to) : undefined);

// menus where top/bottom/left/right mean a place on the stage, screen or picture
const PLACE_MENUS = new Set([
    'motion_move_sprite_to_scene_side',
    'toastnotifs_menu_positions', 'toastnotifs_showToastNew', 'toastnotifs_showImageToast',
    'MouseCursor_menu_imagePositions',
    'cubesterWindowControls_menu_MOVE', 'cubesterWindowControls_moveToPresets',
    'g1nxIrisText_menu_ALIGN', 'g1nxIrisText_setAlign',
    'SPpopups_menu_ALIGNMENT', 'SPpopups_setPopupAlign', 'SPpopups_setInputAlign',
    'pmTilemap_menu_edges', 'pmTilemap_usedArea', 'pmPathfinding_menu_properties', 'pmPathfinding_gridProperty',
    'videoSensing_menu_direction', 'videoSensing_whenTilted',
    'xeltallivSimple3D_menu_directions', 'xeltallivSimple3D_readMeasuredText',
    'event_whenmousescrolled', 'sensing_mousescrolling'
]);
const PLACES = [
    // longest first: "top left" before "top"
    [/^(top[ -]left)\b/, '↖'], [/^(top[ -]right)\b/, '↗'], [/^(bottom[ -]left)\b/, '↙'], [/^(bottom[ -]right)\b/, '↘'],
    [/^(top|top-center|up)\b(?!-)/, '↑'], [/^(bottom|bottom-center|down)\b(?!-)/, '↓'],
    [/^(left|center-left)\b(?!-)/, '←'], [/^(right|center-right)\b(?!-)/, '→']
];
const KEYS = {'up arrow': '↑', 'down arrow': '↓', 'right arrow': '→', 'left arrow': '←'};
const ROTATION_STYLES = {'left-right': '↔', 'up-down': '↕', 'all around': '↻', 'don\'t rotate': '⊘'};
const ampersand = text => sub(text, /\band\b/g, '&');
const char = text => sub(text, /\bcharacter(s?)\b/g, 'char$1');
const spacebar = text => (text === 'space' ? 'spacebar' : undefined);
const exactly = text => sub(text, /^(===|exactly equals)/, 'exactly =');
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
    hourglass: ['M2 1h12v2H2zM2 13h12v2H2zM4 4h8L8 8l4 4H4l4-4z'],
    stop: ['M2 2h12v12H2z'],
    play: ['M3 1l11 7-11 7z'],
    pause: ['M3 2h4v12H3zM9 2h4v12H9z'],
    resume: ['M3 1l11 7-11 7zM5 4.6v6.8L10.3 8z'], // hollow, like the button above the stage while paused
    camera: ['M1 4h10v8H1z', 'M12 7l3-3v8l-3-3z'],
    video: ['M1 2h14v12H1zM2 3v2h2V3zM5 3v2h2V3zM9 3v2h2V3zM12 3v2h2V3zM3 6v4h10V6zM2 11v2h2v-2zM5 11v2h2v-2zM9 11v2h2v-2zM12 11v2h2v-2z'],
    note: ['M7 1h2v9H7z', 'M3 10h6v5H3z', 'M9 1l4 3v4L9 5z'],
    pointer: ['M3 1l10 9H8.5l2.5 5-2 1-2.5-5L3 14z'],
    fullscreen: ['M1 1h5v2H3v3H1zM10 1h5v5h-2V3h-3zM1 10h2v3h3v2H1zM13 10h2v5h-5v-2h3z'],
    width: ['M0 8l5-5v4h6V3l5 5-5 5V9H5v4z'],
    height: ['M8 0l5 5H9v6h4l-5 5-5-5h4V5H3z'],
    key: ['M0 3h8v10H0zM2.5 5.5v5h3v-5z', 'M8 6.5h8V12h-2.5V9.5H12V11H9.8V9.5H8z'],
    lock: ['M2 7h12v8H2zM7 9v4h2V9z', 'M4 7V1h8v6h-2V3H6v4z'],
    close: ['M3 1l5 5 5-5 2 2-5 5 5 5-2 2-5-5-5 5-2-2 5-5-5-5z'],
    pen: ['M10 1l5 5-7.5 7.5-5-5z', 'M1.8 9.8l4.4 4.4L1 15z'],
    clipboard: ['M2 2h3V1h6v1h3v13H2zM6 2v2h4V2zM4 6v2h8V6zM4 10v2h8v-2z'],
    folder: ['M1 3h5l2 2h7v9H1z'],
    gamepad: ['M2 4h12v2h1v7h-3l-2-2H6l-2 2H1V6h1zM4 5v1H3v2h1v1h2V8h1V6H6V5zM10 6v2h2V6z'],
    list: ['M1 2h14v3H1zM1 6.5h14v3H1zM1 11h14v3H1z']
};
// the verb a block starts with, except in blocks where the picture would mislead ("stop checking" a case, "start
// with" a transformation, triangles that are not drawn, the text block that hides what "show" names)
const NOT_VERB = /^(control_exitCase|xeltallivSimple3D_matStart\w*|penP_setCullMode|g1nxIrisText_clearText)$/;
const verb = re => ctx => (ctx.first && !NOT_VERB.test(ctx.type) ? re : undefined);
const inBlocks = (types, re) => ctx => (types.test(ctx.type) ? re : undefined);
// "key" is an encryption or a translation key only here: a key of the keyboard has no picture
const RECORDING = /^SPrecording2_/; // "start" is also a place in a text (trim)
const DATA_KEY = /^(gaimeriCryptoExtension|embintranslation)_/;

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
            option: (text, ctx) => (text === 'number' && /^looks_(costume|backdrop)numbername$/.test(ctx.type) ? '#' : undefined)
        },
        compact: {label: text => sub(text, /\bnumber\b(?! of\b)/g, '#')} // "number of" (a count) stays words
    },
    {
        id: 'keys', word: 'spacebar / up arrow …', symbol: 'spacebar / ↑ ↓ → ←', // "spacebar" in both modes
        words: {option: spacebar},
        symbols: {option: text => (Object.hasOwn(KEYS, text) ? KEYS[text] : spacebar(text))}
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
        // the same in both modes: three bars mean a list
        id: 'exactlyEqual', word: 'exactly =', symbol: 'exactly =',
        words: {label: exactly, option: exactly},
        symbols: {label: exactly, option: exactly}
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
        words: {label: text => sub(text, / & /g, ' and '), option: text => sub(text, / & /g, ' and '), heading: text => sub(text, / & /g, ' and ')},
        compact: {label: ampersand, option: ampersand}
    },
    {id: 'character', word: 'character', symbol: 'char', compact: {label: char, option: char}},
    {id: 'angle', word: 'angle', symbol: '∠', compact: {label: text => sub(text, /\bangle\b/g, '∠')}},
    {id: 'squared', word: 'squared magnitude', symbol: 'magnitude²', compact: {label: text => sub(text, /\bsquared (\w+)/g, '$1²')}},
    {
        id: 'units', word: 'pixels / percent / minutes / hours', symbol: 'px % min h', // "days" stays a word
        compact: {
            label: (text, ctx) => (ctx.afterValue ? text.replace(/^pixels?\b/, 'px').replace(/^percent\b/, '%')
                .replace(/^minutes?\b/, 'min')
                .replace(/^hours?\b/, 'h') : undefined)
        }
    },
    {
        id: 'orElse', word: 'or else / if empty', symbol: '|| ??',
        words: {option: text => ({'||': 'or else', '??': 'if empty'}[text])}
    },
    // pictures (symbols mode only); "volume heard" before "volume": the first concept wins a tie
    {id: 'volumeHeard', word: 'volume heard', symbol: 'microphone', icon: {name: 'microphone', label: /\bvolume heard\b/, option: /^volume heard$/, value: /^LOUDNESS$/}},
    {id: 'sound', word: 'sound / volume', symbol: 'speaker', icon: {name: 'speaker', label: /\b(sounds?|volume)\b/}},
    {id: 'show', word: 'show / shown', symbol: 'eye', icon: {name: 'eye', label: ctx => (verb(/^show\b/)(ctx) || /\bshown\b/), option: /^show$/, fixed: /^show$/}},
    {id: 'hide', word: 'hide', symbol: 'crossed eye', icon: {name: 'eyeCrossed', label: verb(/^hide\b/), option: /^hide$/, fixed: /^hide$/}},
    {id: 'delete', word: 'delete', symbol: 'bin', icon: {name: 'bin', label: /\bdelete\b/}},
    {id: 'random', word: 'pick random / random', symbol: 'dice', icon: {name: 'dice', label: /\b(pick )?random\b/, option: /^random\b/, value: /^_random_$/}},
    {id: 'wait', word: 'wait', symbol: 'hourglass', icon: {name: 'hourglass', label: /\bwait\b/}},
    {id: 'stop', word: 'stop', symbol: 'square', icon: {name: 'stop', label: verb(/^stop\b/), option: /^stop$/, fixed: /^stop$/, menus: RECORDING}},
    {id: 'play', word: 'play / start', symbol: 'triangle', icon: {name: 'play', label: verb(/^(play|start)\b/), option: /^start$/, fixed: /^start$/, menus: RECORDING}},
    {id: 'pause', word: 'pause', symbol: 'two bars', icon: {name: 'pause', label: verb(/^pause\b/), option: /^pause$/, fixed: /^pause$/}},
    {id: 'resume', word: 'resume', symbol: 'hollow triangle', icon: {name: 'resume', label: verb(/^resume\b/), option: /^resume$/, fixed: /^resume$/}},
    {id: 'close', word: 'close', symbol: 'cross', icon: {name: 'close', label: verb(/^close\b/)}},
    // the camera of the stage, not the webcam
    {id: 'camera', word: 'camera', symbol: 'camera', icon: {name: 'camera', label: ctx => (/^videoSensing_/.test(ctx.type) ? undefined : /\bcamera\b/)}},
    {id: 'video', word: 'video', symbol: 'film', icon: {name: 'video', label: /\bvideos?\b/}},
    {id: 'note', word: 'note / notes', symbol: 'music note', icon: {name: 'note', label: /\bnotes?\b/}},
    {id: 'mouse', word: 'mouse / mouse-pointer', symbol: 'pointer', icon: {name: 'pointer', label: /\bmouse(-pointer)?\b/, option: /^mouse(-pointer)?\b/, value: /^_mouse_$/, fixed: /^mouse /}},
    {id: 'fullscreen', word: 'fullscreen', symbol: 'four corners', icon: {name: 'fullscreen', label: /\bfullscreen\b/, option: /\bfullscreen$/, fixed: /^(full|windowFull)$/}},
    // not the thickness of a line
    {id: 'width', word: 'width', symbol: 'arrow left-right', icon: {name: 'width', label: /(?<!stroke |border )\bwidth\b/, option: /(?<!stroke |border )\bwidth$/, fixed: /^/}},
    {id: 'height', word: 'height', symbol: 'arrow up-down', icon: {name: 'height', label: /\bheight\b/, option: /\bheight$/, fixed: /^/}},
    {id: 'dataKey', word: 'key', symbol: 'key', icon: {name: 'key', label: inBlocks(DATA_KEY, /\bkey\b/)}},
    {id: 'lock', word: 'lock / locked', symbol: 'padlock', icon: {name: 'lock', label: /\block(ed)?\b/, option: /\block(ed)?$/, fixed: /^/}},
    {id: 'pen', word: 'pen', symbol: 'pencil', icon: {name: 'pen', label: /\bpen\b(?![+-])/}},
    {id: 'clipboard', word: 'clipboard', symbol: 'clipboard', icon: {name: 'clipboard', label: /\bclipboard\b/}},
    {id: 'folder', word: 'folder / directory', symbol: 'folder', icon: {name: 'folder', label: /\b(folder|directory)\b/, option: /^folder$/, fixed: /^folder$/}},
    {id: 'gamepad', word: 'gamepad / pad', symbol: 'gamepad', icon: {name: 'gamepad', label: ctx => (/^Gamepad_/.test(ctx.type) ? /\b(gamepad|pad)\b/ : /\bgamepad\b/), option: /^gamepad\b/, fixed: /^gamepad /}},
    {id: 'list', word: 'list / lists', symbol: 'three bars', icon: {name: 'list', label: /\blists?\b/, option: /\blist$/, fixed: /^bytes$/}}
];

// the texts of custom blocks are the user's own words: never replaced
export const isOwnText = type => /^(procedures|argument)_/.test(type || '');
// menus whose list is fixed although a function makes it
const FIXED_MENUS = /^pmInputMap_menu_(inputs|keys)$/;
export const isFixedMenu = (type, generator) => Array.isArray(generator) || FIXED_MENUS.test(type || '');
// the picture of a menu item: {name, rest, after (the picture follows the rest)}, or null
export const findOptionIcon = (icons, text, value, fixed, type) => {
    if (typeof text !== 'string') return null;
    for (const icon of icons) {
        if (icon.menus && !icon.menus.test(type)) continue;
        if (!(icon.value && icon.value.test(value)) && !(fixed && icon.fixed && icon.fixed.test(value))) continue;
        const match = icon.option.exec(text);
        if (!match) continue;
        const before = text.slice(0, match.index).trim();
        const after = text.slice(match.index + match[0].length).trim();
        if (!before) return {name: icon.name, rest: after, after: false};
        if (!after) return {name: icon.name, rest: before, after: true};
    }
    return null;
};

// a picture: an <svg> of plain filled paths in the colour of its class
const SVG_NS = 'http://www.w3.org/2000/svg';
export const ICON_SIZE = 16; // block units, the height of the block text
export const makeIcon = name => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', ICON_SIZE);
    svg.setAttribute('height', ICON_SIZE);
    for (const d of ICONS[name]) {
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', d);
        path.setAttribute('fill-rule', 'evenodd');
        svg.appendChild(path);
    }
    return svg;
};
// a block text split into texts and pictures, or null when it has no picture
export const splitIcons = (icons, text, ctx) => {
    if (!icons.length) return null;
    const pieces = [];
    let rest = text;
    let joined = false;
    for (;;) {
        let best = null;
        for (const icon of icons) {
            const re = typeof icon.label === 'function' ? icon.label(ctx) : icon.label;
            const match = re && re.exec(rest);
            if (match && (!best || match.index < best.match.index)) best = {icon, match};
        }
        if (!best) break;
        const before = rest.slice(0, best.match.index);
        if (before.trim()) pieces.push({text: before.trim(), joined});
        pieces.push({word: best.match[0], name: best.icon.name});
        rest = rest.slice(best.match.index + best.match[0].length);
        joined = !/^\s/.test(rest); // text glued to the picture stays glued
    }
    if (!pieces.length) return null;
    if (rest.trim()) pieces.push({text: rest.trim(), joined});
    return pieces;
};

// shared by the setting and by compacted blocks (section 446), which always show every symbol, in words mode too
export const isEnglish = locale => /^en(-|$)/.test(locale || 'en');
export const applyRules = (list, text, ctx) => {
    for (const rule of list) {
        const changed = rule(text, ctx);
        if (typeof changed === 'string') text = changed;
    }
    return text;
};
// the symbols of the setting, then the shorter forms of compacted blocks
const compactRules = kind => ['symbols', 'compact'].flatMap(form =>
    CONCEPTS.filter(c => c[form] && c[form][kind]).map(c => c[form][kind]));
const COMPACT_LABEL_RULES = compactRules('label');
const COMPACT_OPTION_RULES = compactRules('option');
const LABEL_ICONS = CONCEPTS.filter(c => c.icon && c.icon.label).map(c => c.icon);
const OPTION_ICONS = CONCEPTS.filter(c => c.icon && c.icon.option).map(c => c.icon);
// a block text of a compacted block: [{text} | {word, name (of the picture)}]
export const symbolLabel = (text, ctx) => {
    const changed = applyRules(COMPACT_LABEL_RULES, text, ctx);
    return splitIcons(LABEL_ICONS, changed, ctx) || [{text: changed}];
};
// a menu item of a compacted block: {rest (its text), name (of the picture, if any), after}
export const symbolOption = (text, value, fixed, type) => {
    if (fixed) text = applyRules(COMPACT_OPTION_RULES, text, {type});
    return findOptionIcon(OPTION_ICONS, text, value, fixed, type) || {rest: text};
};
