import {nestMath, readOperators} from 'scratch-vm/src/util/expandable-blocks';
import {statusStopOn} from './pm-theme-colors.js';

// Section 530. Limits apply to the operand, never to the result of a relative change.
// Unlisted inputs have no known fixed correction. Pickers and menus own their choices.
const limits = new Map();
const range = (min, max = Infinity, mode = 'limit') => ({
    min, max, mode,
    hint: max === Infinity ? `≥${min}` : `${min}-${max}`
});
const percent = range(0, 100);
const positive = range(0);
const one = range(1);
const signed = range(-100, 100);
const add = (rule, ...keys) => {
    for (const key of keys) {
        const [type, names] = key.split('.');
        if (!limits.has(type)) limits.set(type, new Map());
        for (const name of names.split(',')) limits.get(type).set(name, rule);
    }
};
add(percent, 'lmsSoundExpanded_setProjectVolume.VALUE', 'g1nxIrisText_setCharacterMaskCoverage.COVERAGE',
    'g1nxIrisText_setCharacterMaskOpacity.OPACITY', 'sound_setvolumeto.VOLUME', 'lmsVideo_setVolume.VALUE',
    'g1nxLighting_spriteTouchingLightSensitivity.SENSITIVITY',
    'g1nxLighting_setShadowOpacity.OPACITY', 'g1nxLighting_setBgOpacity.OPACITY',
    'g1nxLighting_settingSetShadowOpacity.OPACITY', 'g1nxLighting_settingSetBgOpacity.OPACITY',
    'g1nxIrisText_setTextShadowOpacity.PCT', 'g1nxIrisText_setTextBackgroundOpacity.PCT',
    'g1nxIrisText_setTextBorderOpacity.PCT', 'g1nxIrisText_setCharOpacity.PCT',
    'g1nxIrisText_borderMarkup.OPACITY', 'g1nxIrisText_shadowMarkup.OPACITY', 'g1nxIrisText_blurMarkup.INTENSITY',
    'penP_RGB2HEX.R,G,B', 'lmsSoundExpanded_setDelay.TIME', 'lmsSoundExpanded_setTremolo.DEPTH',
    'lmsSoundExpanded_setFuzz.LOW,MED1,MED2,HIGH', 'lmsSoundExpanded_setCompress.THRESH,ATTACK,RELEASE,KNEE');
add(positive, 'g1nxIrisText_setCharacterMaskBlur.BLUR', 'theshovelcanvaseffects_setBorder.WIDTH',
    'pen_setPenSizeTo.SIZE', 'control_wait.DURATION', 'control_waitsecondsoruntil.DURATION',
    'control_repeatForSeconds.TIMES', 'pmRays_castRay.LENGTH', 'pmRays_rayDistance.LENGTH',
    'pmTilemap_setTilesetGaps.SPACING,MARGIN', 'pmTilemap_setSize.SIZE', 'lmsVideo_setPlaybackRate.RATE',
    'jgTween_tweenVariable.SEC', 'jgTween_tweenXY.SEC', 'jgTween_tweenProperty.SEC', 'jgTween_tweenC.SEC',
    'g1nxLighting_settingSetBloomAmount.VALUE', 'g1nxLighting_settingSetContrast.VALUE',
    'g1nxIrisText_setTypingSpeed.SECONDS', 'g1nxIrisText_setAllTypingSpeeds.SECONDS',
    'g1nxIrisText_setCustomTypingSpeed.SECONDS', 'g1nxIrisText_setLineHeight.HEIGHT',
    'g1nxIrisText_setTextShadowBlur.BLUR', 'g1nxIrisText_setTextBackgroundRadius.RADIUS',
    'g1nxIrisText_setTextBackgroundPadding.PADDING', 'g1nxIrisText_setTextBorderSize.SIZE',
    'g1nxIrisText_setBackgroundBorder.SIZE', 'g1nxIrisText_setBackgroundBorderSize.SIZE',
    'g1nxIrisText_setCharScale.PCT', 'g1nxIrisText_animateCharNew.SECS', 'g1nxIrisText_shadowMarkup.BLUR',
    'g1nxIrisText_borderMarkup.SIZE', 'g1nxIrisText_waitMarkup.SECONDS',
    'SPgifManager_addFrame.DELAY', 'SPrecording2_recordForX.TIME', 'SPadvControl_repeatSecUntil.NUM');
add(one, 'SPgifManager_setMargin.W,H', 'beatSync_setBPM.BPM', 'beatSync_setBeatsPerMeasure.NUM', 'beatSync_everyNBeats.N', 'beatSync_whenNthBeatInMeasure.N',
    'g1nxIrisText_setBaseSize.SIZE', 'SPpartEngine_setCanvasQuality.QUALITY',
    'xeltallivSimple3D_setMeshPrimitiveSize.SIZE', 'SPgifManager_deleteFrame.NUM');
add(range(0, Infinity, 'round'), 'control_repeat.TIMES', 'SPadvControl_repeatForUntil.NUM');
add(range(1, Infinity, 'round'), 'g1nxLighting_settingSetPixelSize.SIZE', 'pmEventsExpansion_everyDuration.DURATION');
add(range(0, 1), 'g1nxLighting_settingSetBloomRadius.VALUE', 'g1nxLighting_settingSetBloomThreshold.VALUE');
add(range(-1, 1), 'g1nxLighting_settingSetColorTemp.VALUE');
add(range(0, 1000), 'pmAnimation_setFps.FPS');
add(range(0.01), 'pmAnimation_setFrameLength.LENGTH');
add(range(1, 1000000), 'pmPathfinding_setCost.COST');
add(range(0.1, 4), 'ObscurasMIDITools_setPlaybackRate.RATE');
add(range(10, 1000), 'SPqrCodes_createQR.SIZE');
add(range(1, 100), 'SPgifManager_setQuality.NUM');
add(range(0, 95), 'lmsSoundExpanded_setDelay.FEED');
add(range(10), 'lmsSoundExpanded_setBitcrush.BITS');
add(range(30000), 'lmsSoundExpanded_setBitcrush.FREQ');
add(range(0.001, 100), 'lmsSoundExpanded_setReverb.TIME,DECAY');
add(range(5, 100), 'lmsSoundExpanded_setCompress.RATIO');
add(range(10, 22050), 'lmsSoundExpanded_setPass.FREQ');
add(range(0.0005, 5000), 'lmsSoundExpanded_setPass.PEAK');
add(range(0, 100, 'truncate'), 'numberUtilities_formatShort.DECIMALS');
add(range(0, 100, 'error'), 'numberUtilities_toFixed.DECIMALS', 'numberUtilities_toExponential.DECIMALS',
    'numberUtilities_formatPercentage.DECIMALS');
add(range(1, 100, 'error'), 'numberUtilities_toPrecision.PRECISION');

add(range(0, Infinity, 'truncate'), 'qxsckbignumber_setPrecision.NUM', 'xeltallivSimple3D_setMeshDrawRange.END');
add(range(1, Infinity, 'truncate'), 'xeltallivSimple3D_setMeshDrawRange.START');
add(range(1, 1000), 'xeltallivSimple3D_getFont.SIZE');
add(range(1, 4096), 'xeltallivSimple3D_setCanvasSize.X,Y');
add(range(0, 250, 'fps'), 'runtimeoptions_setFramerate.fps');
add(range(0, 65535, 'ignore'), 'pmTilemap_setTile.TILE', 'pmTilemap_fill.TILE');
add(range(1, 65535, 'ignore'), 'pmTilemap_animateTile.TILE', 'pmTilemap_stopAnimation.TILE', 'pmTilemap_setSolid.TILE');
add(range(1, 65535, 'false'), 'pmTilemap_touchingTile.TILE');
add(range(1, 65535, 'frames'), 'pmTilemap_animateTile.FRAMES');

add(range(0, Infinity, 'ceil'), 'control_for_each.VALUE');
add({...range(1000, 4999, 'close'), hint: '1000 / 3000-4999'},
    'gsaWebsocket_closeWithCode.CODE', 'gsaWebsocket_closeWithReason.CODE');

add(range(1, Infinity, 'round'), 'runtimeoptions_setDimensions.width,height');
add(range(1, Infinity, 'ignore'), 'pmAnimation_setFrameLength.FRAME', 'pmAnimation_removeFrame.FRAME');
add(range(1, Infinity, 'empty'), 'pmAnimation_frameCostume.FRAME');
const cell = mode => range(-16777215, 16777215, mode);
add(cell('cell'), 'pmTilemap_setTile.COLUMN,ROW', 'pmTilemap_setTurn.COLUMN,ROW',
    'pmTilemap_fill.COLUMN1,ROW1,COLUMN2,ROW2', 'pmTilemap_loadTiled.COLUMN,ROW');
add(cell('cellZero'), 'pmTilemap_tileAt.COLUMN,ROW', 'pmTilemap_turnAt.COLUMN,ROW');
add(cell('cellFalse'), 'pmTilemap_isSolid.COLUMN,ROW');
const amounts = new Map();
for (const bits of [8, 16, 32]) {
    const rule = range(0, 65536 / (bits / 8), 'quota');
    amounts.set(`uint${bits}array`, rule);
    amounts.set(`int${bits}array`, rule);
}
const pitch = range(-1000, 1000);
const effects = new Map([['ghost', percent], ['brightness', signed]]);
const sound = new Map([['pan', signed], ['pitch', pitch]]);
const pen = new Map([['saturation', percent], ['brightness', percent], ['transparency', percent]]);
const unit = range(-1, 1, 'nan');
const domains = new Map([['asin', unit], ['acos', unit], ['sqrt', range(0, Infinity, 'nan')]]);
const menus = new Map([
    ['gaimeriCryptoExtension_randomValues', ['SCALE', amounts, 'AMOUNT']],
    ['operator_mathop', ['OPERATOR', domains, 'NUM']],
    ['looks_seteffectto', ['EFFECT', effects]],
    ['pmTilemap_setEffect', ['EFFECT', effects]],
    ['sound_seteffectto', ['EFFECT', sound]],
    ['pen_setPenColorParamTo', ['COLOR_PARAM', pen]]
]);

const ruleFor = (block, name) => {
    const menu = menus.get(block.type);
    if (menu && name === (menu[2] || 'VALUE')) {
        const [key, choices] = menu;
        const child = block.getInputTargetBlock(key);
        if (child && !child.isShadow()) return;
        const value = child ? child.inputList[0].fieldRow[0].getValue() : block.getFieldValue(key);
        return choices.get(String(value).toLowerCase());
    }
    const rules = limits.get(block.type);
    return rules && rules.get(name);
};

const rounded = new Set(['round', 'ignore', 'false', 'frames', 'empty']);
const convert = (rule, n) => {
    if (rule.mode === 'ceil') return Math.ceil(n);
    if (rounded.has(rule.mode)) return Math.round(n);
    if (rule.mode.startsWith('cell') || rule.mode === 'quota') return Math.floor(n);
    if (rule.mode === 'truncate' || rule.mode === 'error') return Math.trunc(n);
    return n;
};
const normalize = (rule, n) => {
    if (rule.mode === 'close' && n < 3000) return n <= 2000 ? 1000 : 3000;
    n = convert(rule, n);
    return Math.max(rule.min, Math.min(rule.max, n));
};

// Prove bounds without running project code (even a variable-free reporter can have side effects).
// Bail out on unrecognised operations, non-finite numbers and large expressions.
const bounds = (...xs) => xs.every(Number.isFinite) ? [Math.min(...xs), Math.max(...xs)] : null;
const combine = (op, a, b) => {
    if (!a || !b) return null;
    const [x, y] = a;
    const [u, v] = b;
    switch (op) {
    case '+': return bounds(x + u, y + v);
    case '-': return bounds(x - v, y - u);
    case '*': return bounds(x * u, x * v, y * u, y * v);
    case '/': return u <= 0 && v >= 0 ? null : bounds(x / u, x / v, y / u, y / v);
    case '^': return x === y && u === v ? bounds(Math.pow(x, u)) : null;
    case '%': {
        if (x !== y || u !== v || u === 0) return null;
        const remainder = x % u;
        return bounds(remainder / u < 0 ? remainder + u : remainder);
    }
    default: return null;
    }
};
const infer = (b, budget) => {
    if (!b || --budget.left < 0) return null;
    if (b.isShadow()) {
        const f = b.getField('NUM') || b.getField('TEXT') || b.getField('NOTE');
        return f ? bounds(Number(f.getValue())) : null;
    }
    const input = name => infer(b.getInputTargetBlock(name), budget);
    switch (b.type) {
    case 'operator_mathop': {
        const a = input('NUM');
        if (!a || a[0] !== a[1]) return null;
        const op = String(b.getFieldValue('OPERATOR')).toLowerCase();
        if (op === 'ceiling') return bounds(Math.ceil(a[0]));
        if (['abs', 'floor', 'sign', 'sqrt', 'log2'].includes(op)) return bounds(Math[op](a[0]));
        return null;
    }
    case 'operator_length': {
        const text = b.getInputTargetBlock('STRING');
        return text && text.type === 'text' && text.isShadow() ? bounds(text.getFieldValue('TEXT').length) : null;
    }
    case 'operator_round': {
        const a = input('NUM');
        return a && a.map(Math.round);
    }
    case 'operator_random': {
        const a = input('FROM');
        const c = input('TO');
        // Integer endpoints stay within the inclusive interval.
        return a && c && [...a, ...c].every(Number.isSafeInteger) && a[0] === a[1] && c[0] === c[1] &&
            Number.isSafeInteger(Math.abs(a[0] - c[0]) + 1) ? bounds(a[0], c[0]) : null;
    }
    case 'operator_expandableMath': {
        const mutation = b.mutationToDom();
        const count = Number(mutation.getAttribute('inputcount'));
        if (!(count > 0 && count <= budget.left)) return null;
        const values = Array.from({length: count}, (_, i) => input(`NUM${i + 1}`));
        return nestMath(values, readOperators({menuvalues: mutation.getAttribute('menuvalues')}, count, '+'), combine);
    }
    default: return null;
    }
};

const outside = new Map([
    ['ignore', 'ignored'], ['cell', 'ignored'], ['cellZero', 'returns 0'], ['empty', 'returns empty text'],
    ['false', 'returns false'], ['cellFalse', 'returns false'], ['nan', 'gives NaN'], ['error', 'range error']
]);
const warning = (b, rule) => {
    if (!rule) return '';
    const result = infer(b, {left: 64});
    if (!result) return '';
    const [lo, hi] = result;
    const exact = lo === hi;
    const value = exact ? lo : `${lo}–${hi}`;
    const prefix = `${rule.hint} | ${value} `;
    if (rule.mode === 'close') {
        return hi < 1000 || lo > 4999 || (lo > 1000 && hi < 3000) ? `${prefix}replaced by 1000` : '';
    }
    const low = convert(rule, hi) < rule.min;
    const high = convert(rule, lo) > rule.max;
    if (!low && !high) {
        const n = convert(rule, lo);
        if (!exact || n === lo) return '';
        const verb = rule.mode === 'error' || rule.mode === 'truncate' ? 'truncated' : 'rounded';
        return `${prefix}${verb} to ${n}`;
    }
    if (rule.mode === 'fps' && low) return `${prefix}raised to 1`;
    if (rule.mode === 'quota' && high) return `${prefix}size error`;
    if (rule.mode === 'frames' && low) return `${prefix}ignored`;
    if (outside.has(rule.mode)) return prefix + outside.get(rule.mode);
    return prefix + (low ? `raised to ${rule.min}` : `lowered to ${rule.max}`);
};

const numeric = new Set(['math_number', 'math_positive_number', 'math_whole_number', 'math_integer',
    'text', 'math_angle', 'note']);
const socket = b => {
    if (!b || !b.outputConnection) return;
    const c = b.outputConnection.targetConnection;
    if (c && c.getInputTypeShape_() === 2) return c;
};
const ruleOf = b => {
    const c = socket(b);
    return c && ruleFor(c.sourceBlock_, c.inputName_);
};

export default function patchRoundInputs (B) {
    const proto = B.FieldTextInput.prototype;
    if (proto.pmRound) return;
    proto.pmRound = true;
    const note = range(0, B.FieldNote.MAX_NOTE);
    const fieldRule = f => {
        const b = f.sourceBlock_;
        if (!b || !numeric.has(b.type) || !b.isShadow()) return;
        return b.type === 'note' ? note : ruleOf(b);
    };

    // Only the toolbox creates new defaults. Leave loaded scripts, pasted blocks and edits alone.
    // Clear the stored shadow as well so pulling out a reporter restores a blank input.
    const fill = function (connection, type, value, field) {
        const round = type === 'math_number' || connection.getInputTypeShape_() === 2;
        return B.Blocks[this.type].fillInBlock.call(this, connection, type, round ? '' : value,
            round && !field ? 'NUM' : field);
    };
    const build = B.Xml.domToBlockHeadless_;
    B.Xml.domToBlockHeadless_ = function (xml, workspace) {
        const block = build.apply(this, arguments);
        if (block && block.fillInBlock && block.onExpandableButtonClicked_ && B.Blocks[block.type].fillInBlock) {
            block.fillInBlock = fill;
        }
        if (workspace.isFlyout && block && !block.isShadow()) {
            for (const input of block.inputList) {
                if (input.type !== B.INPUT_VALUE) continue;
                const c = input.connection;
                const child = c.targetBlock();
                if (!child || !numeric.has(child.type) || !child.isShadow() || !socket(child)) continue;
                const f = child.inputList[0].fieldRow[0];
                if (!(f instanceof B.FieldTextInput)) continue;
                f.setText('');
                const dom = c.getShadowDom();
                if (dom) {
                    const empty = dom.cloneNode(true);
                    for (const field of empty.getElementsByTagName('field')) field.textContent = '';
                    c.setShadowDom(empty);
                }
            }
        }
        return block;
    };

    const display = proto.getDisplayText_;
    proto.getDisplayText_ = function () {
        const rule = !this.text_ && fieldRule(this);
        if (this.textElement_) this.textElement_.style.opacity = rule ? '0.58' : '';
        return rule ? rule.hint : display.call(this);
    };
    const show = proto.showEditor_;
    proto.showEditor_ = function (...args) {
        const result = show.apply(this, args);
        const html = B.FieldTextInput.htmlInput_;
        const rule = fieldRule(this);
        if (html) {
            html.placeholder = rule ? rule.hint : '';
            html.classList.toggle('pmRangeInput', Boolean(rule));
        }
        return result;
    };
    // Validate at commit so a sign, decimal point or partial exponent can be typed.
    const save = proto.maybeSaveEdit_;
    proto.maybeSaveEdit_ = function (...args) {
        const html = B.FieldTextInput.htmlInput_;
        const rule = fieldRule(this);
        if (html && rule && html.value !== '') {
            const n = Number(html.value);
            const next = normalize(rule, n);
            if (!html.value.trim() || !Number.isFinite(next)) html.value = '';
            else if (next !== n) html.value = String(next);
        }
        return save.apply(this, args);
    };
    const validate = proto.callValidator;
    proto.callValidator = function (value) {
        if (value === '' && this.sourceBlock_ && ['math_angle', 'note'].includes(this.sourceBlock_.type)) return '';
        return validate.call(this, value);
    };

    // A non-serialised label participates in normal block layout, including nested reporters.
    const mark = (block, message) => {
        let label = block.pmRangeLabel;
        if (!message) {
            label.dispose();
            block.pmRangeLabel = null;
            return;
        }
        if (!label) {
            label = block.pmRangeLabel = new B.FieldLabel('ⓘ');
            label.setSourceBlock(block);
            label.init();
            label.row = new B.Input(B.DUMMY_INPUT, '', block, null);
            label.row.fieldRow.push(label);
        }
        const el = label.textElement_;
        el.tooltip = message;
        el.style.setProperty('fill', statusStopOn(block.getColour()), 'important');
        el.style.pointerEvents = 'all';
    };
    const refresh = (child, rule) => {
        if (!child || !child.rendered || child.pmLastRule === rule) return;
        child.pmLastRule = rule;
        if (child.isShadow()) child.inputList[0].fieldRow[0].size_.width = 0;
        child.render(false);
    };
    const compute = B.BlockSvg.prototype.renderCompute_;
    B.BlockSvg.prototype.renderCompute_ = function (...args) {
        if (this.outputConnection && !this.isShadow() && !this.isInFlyout) {
            this.pmLastRule = ruleOf(this);
            const msg = warning(this, this.pmLastRule);
            if (msg || this.pmRangeLabel) mark(this, msg);
        }
        // Connecting an existing reporter redraws the parent only. A dropdown can
        // also change a connected child's range without changing the child's text.
        const menu = menus.get(this.type);
        if (menu) {
            const name = menu[2] || 'VALUE';
            refresh(this.getInputTargetBlock(name), ruleFor(this, name));
        }
        const rules = limits.get(this.type);
        if (rules && !this.isInFlyout) {
            for (const [name, rule] of rules) refresh(this.getInputTargetBlock(name), rule);
        }
        if (!this.pmRangeLabel) return compute.apply(this, args);
        // Keep the extra row out of the XML, mutations and connection logic.
        this.inputList.push(this.pmRangeLabel.row);
        try {
            return compute.apply(this, args);
        } finally {
            this.inputList.pop();
        }
    };
}

