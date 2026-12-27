/**
 * Block menus with nothing to choose (section 527): the corner triangle is hidden (its room stays, so the
 * field keeps its size) and the list does not open, until there is a second entry, e.g. another sprite.
 */

/** third part of an option that only shows up while something is typed in the list's search bar */
export const SEARCH_ONLY = 'search-only';

const isChoice = (option, value) =>
    // eslint-disable-next-line eqeqeq
    option[1] != value && option[2] !== 'disabled' && option[2] !== SEARCH_ONLY;

/**
 * @param {object} field a FieldDropdown
 * @param {Array} [options] its entries, if already known
 * @returns {boolean} whether the list has an entry other than the chosen one
 */
export const hasChoice = (field, options) => {
    try {
        return (options || field.getOptions()).some(option => isChoice(option, field.getValue()));
    } catch {
        return true; // a menu that cannot be read now
    }
};

/**
 * @param {object} B ScratchBlocks
 * @param {VirtualMachine} vm the vm
 */
export default function patchMenuChoices (B, vm) {
    const Dropdown = B.FieldDropdown;
    /** fields whose entries are worked out by a function, so they can change */
    const dynamic = new Set();
    /** those of them that were drawn since the last check */
    let drawn = new Set();
    let frame = 0;
    let timer = 0;

    const showArrow = (field, show) => {
        const display = show ? '' : 'none';
        if (field.arrow_ && field.arrow_.style.display !== display) field.arrow_.style.display = display;
    };

    const check = fields => {
        // the same menu of the same kind of block has the same entries: read once per check
        const read = new Map();
        for (const field of fields) {
            const block = field.sourceBlock_;
            if (!block || !block.workspace) {
                dynamic.delete(field);
                continue;
            }
            const key = `${block.workspace.id} ${block.type} ${field.name}`;
            if (!read.has(key)) {
                let options = null;
                try {
                    options = field.getOptions();
                } catch { /* not readable yet: the triangle stays */ }
                read.set(key, options);
            }
            const options = read.get(key);
            showArrow(field, !options || hasChoice(field, options));
        }
    };

    const init = Dropdown.prototype.init;
    Dropdown.prototype.init = function (...args) {
        const isNew = !this.fieldGroup_;
        if (isNew && this.isOptionListDynamic()) dynamic.add(this);
        return init.apply(this, args);
    };

    const positionArrow = Dropdown.prototype.positionArrow;
    Dropdown.prototype.positionArrow = function (...args) {
        const width = positionArrow.apply(this, args);
        if (!this.isOptionListDynamic()) {
            showArrow(this, this.menuGenerator_.length > 1 || hasChoice(this));
        } else if (this.arrow_) {
            drawn.add(this);
            if (!frame) {
                frame = requestAnimationFrame(() => {
                    frame = 0;
                    const fields = drawn;
                    drawn = new Set();
                    check(fields);
                });
            }
        }
        return width;
    };

    // sprites, costumes, sounds, variables … were added, removed or renamed
    vm.on('PROJECT_CHANGED', () => {
        if (timer) return;
        timer = setTimeout(() => {
            timer = 0;
            check(dynamic);
        }, 100);
    });
}
