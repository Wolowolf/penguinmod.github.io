// Editor-only checks for square text inputs and conditions. Never invoke project blocks.
import Cast from 'scratch-vm/src/util/cast';
import Color from 'scratch-vm/src/util/color';
import {validateArray} from 'scratch-vm/src/util/json-block-utilities';
import {nestBool, readCompareOperators, readOperators} from 'scratch-vm/src/util/expandable-blocks';

const formats = new Map();
const add = (type, name, hint, check) => {
    if (!formats.has(type)) formats.set(type, new Map());
    formats.get(type).set(name, {mode: 'format', hint, check});
};
const object = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const json = (accept, error = 'ignored', wrongType = 'ignored') => text => {
    try {
        return accept(JSON.parse(text)) ? '' : wrongType;
    } catch {
        return error;
    }
};
const letters = '["a", "b", "c"]';
const hex = '#ABEF09';
add('data_arraylist', 'VALUE', letters, text => validateArray(text).isValid ? '' : 'empty list');
add('HyperSense2SP_setAskList', 'LIST', letters, json(v => Array.isArray(v) && v.length));
add('penP_setMatrixInShaderArray', 'array', '[1, 0, 0, 1]', json(Array.isArray, 'parse error'));
add('SharkPoolSharktilities_shuffleArray', 'WORDS', letters,
    json(Array.isArray, 'returns Invalid Array', 'returns Invalid Array'));
add('truefantomnetwork_set_headers_json_block', 'JSON', '{"Accept":"*/*"}', json(object));
add('g1nxIrisText_applyExportSettings', 'SETTINGS', '{"version":1}', json(object));
add('g1nxIrisText_setCharacterStyle', 'STYLE', `{"color":"${hex}"}`, json(object));
for (const type of ['set_translation_json', 'set_lang_translation_json']) {
    add(`embintranslation_${type}`, 'json', '{"hi":"Hello"}', json(v => !Array.isArray(v), 'parse error'));
}
for (const model of ['RGB', 'HSV']) {
    const keys = model.toLowerCase().split('');
    const example = model === 'RGB' ? '{"r":255,"g":0,"b":9}' : '{"h":90,"s":1,"v":1}';
    add(`SPcolorMaster_${model}2hex`, 'COLOR', example, text => {
        try {
            const value = JSON.parse(text);
            return object(value) && keys.every(k => Object.hasOwn(value, k)) ? '' : `expected ${keys.join(', ')}`;
        } catch {
            return 'returns #000000';
        }
    });
}
// These two extensions differ on whether the leading # is mandatory.
for (const key of ['BG', 'COLOR']) {
    add('toastnotifs_setTypeStyle', key, hex, text =>
        text.startsWith('#') && Color.strictHexToRgb(text) ? '' : 'uses default');
}
for (const type of ['setAmbient', 'settingSetAmbient', 'setLightColor', 'createAreaLight',
    'createPointLight', 'createSpotLight']) {
    add(`g1nxLighting_${type}`, 'COLOR', hex, text => Color.strictHexToRgb(text) ? '' : 'uses white');
}
add('SPcolorMaster_convPen', 'COLOR', hex, text =>
    /^#[\da-f]{6}([\da-f]{2})?$/i.test(text) ? '' : 'expected 6 or 8 hex digits');

const compare = (op, x, y) => {
    if (x === undefined || y === undefined) return;
    if (op === 'E') return x === y;
    const c = Cast.compare(x, y);
    switch (op) {
    case 'm': return c > 0;
    case 'M': return c >= 0;
    case 'l': return c < 0;
    case 'L': return c <= 0;
    case 'e': return c === 0;
    case 'n': return c !== 0;
    }
};
const comparisons = new Map([
    ['operator_gt', 'm'], ['operator_gtorequal', 'M'], ['operator_lt', 'l'], ['operator_ltorequal', 'L'],
    ['operator_equals', 'e'], ['operator_notequal', 'n'], ['operator_strictEquals', 'E']
]);
const booleanOps = new Map([
    ['operator_and', 'a'], ['operator_or', 'o'], ['operator_xor', 'x'],
    ['operator_nand', 'n'], ['operator_nor', 'N'], ['operator_xnor', 'X']
]);
const negate = a => typeof a === 'boolean' ? !a : undefined;
const logic = (op, a, b) => {
    if (op === 'n') return negate(logic('a', a, b));
    if (op === 'N') return negate(logic('o', a, b));
    if (op === 'X') return negate(logic('x', a, b));
    if (op === 'a' && (a === false || b === false)) return false;
    if (op === 'o' && (a === true || b === true)) return true;
    if (typeof a !== 'boolean' || typeof b !== 'boolean') return;
    if (op === 'a') return a && b;
    if (op === 'o') return a || b;
    if (op === 'x') return a !== b;
};

const constant = (block, budget) => {
    if (!block || --budget.left < 0) return;
    const type = block.type;
    if (type === 'text' && block.isShadow()) return block.getFieldValue('TEXT');
    if (type === 'checkbox') return block.getFieldValue('CHECKBOX') === 'TRUE';
    if (type === 'operator_trueBoolean') return true;
    if (type === 'operator_falseBoolean') return false;
    const input = k => constant(block.getInputTargetBlock(k), budget);
    if (type === 'operator_not') return negate(input('OPERAND'));
    if (type === 'operator_boolify') {
        const value = input('ONE');
        if (value !== undefined) return Cast.toBoolean(value);
        return;
    }
    if (type === 'operator_contains') {
        const a = input('STRING1');
        const b = input('STRING2');
        if (a !== undefined && b !== undefined) return String(a).toLowerCase().includes(String(b).toLowerCase());
        return;
    }
    if (comparisons.has(type)) return compare(comparisons.get(type), input('OPERAND1'), input('OPERAND2'));
    if (booleanOps.has(type)) return logic(booleanOps.get(type), input('OPERAND1'), input('OPERAND2'));
    if (type === 'operator_expandableCompare' || type === 'operator_expandableBool' ||
        type === 'operator_expandablejoininputs') {
        const xml = block.mutationToDom();
        const count = Number(xml.getAttribute('inputcount'));
        if (!(count >= 2 && count <= budget.left)) return;
        const mutation = {menuvalues: xml.getAttribute('menuvalues')};
        if (type === 'operator_expandableBool') {
            const values = Array.from({length: count}, (_, i) => input(`BOOL${i + 1}`));
            return nestBool(values, readOperators(mutation, count, 'a'), logic, negate);
        }
        const values = Array.from({length: count}, (_, i) => input(`INPUT${i + 1}`));
        if (type === 'operator_expandablejoininputs') {
            if (!values.includes(undefined)) return values.join('');
            return;
        }
        const tests = readCompareOperators(mutation, count).map((op, i) => compare(op, values[i], values[i + 1]));
        if (tests.includes(false)) return false;
        if (!tests.includes(undefined)) return true;
        return;
    }
    const result = budget.infer(block, budget);
    if (result && result[0] === result[1]) return result[0];
};

const condition = {mode: 'condition'};
export const rulesFor = type => formats.get(type);
export const checkFor = (connection, shape) => {
    if (shape === 1) return condition;
    const fields = formats.get(connection.sourceBlock_.type);
    return fields && fields.get(connection.inputName_);
};
export const checkMessage = (block, rule, infer) => {
    const value = constant(block, {left: 64, infer});
    if (rule === condition) return typeof value === 'boolean' ? `Always ${value}` : '';
    if (value === undefined) return '';
    const text = String(value);
    if (text.length > 65536) return '';
    const result = rule.check(text);
    return result ? `${rule.hint} | ${result}` : '';
};
