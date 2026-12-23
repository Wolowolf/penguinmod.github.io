// Desktop fork (section 485): the "Run order" entry under Variables in the category list. It is not a block category:
// a click opens or closes the sprite order panel (containers/sprite-order.jsx) over the code area. The entry sits
// inside the Variables row, so it moves with it when the categories are dragged into another order.

const ENTRY_CLASS = 'pmSpriteOrderEntry';
const OPEN_CLASS = 'pmSpriteOrderOpen';

let setOpen = null;
let isOpen = false;

/**
 * Add the entry whenever the category list is filled.
 * @param {object} ScratchBlocks the blocks library
 * @param {Function} onSetOpen opens (true) or closes (false) the panel
 */
export const attachSpriteOrderMenu = (ScratchBlocks, onSetOpen) => {
    setOpen = onSetOpen;
    const CategoryMenu = ScratchBlocks.Toolbox.CategoryMenu;
    if (CategoryMenu.prototype.pmSpriteOrder) return;
    CategoryMenu.prototype.pmSpriteOrder = true;

    const originalPopulate = CategoryMenu.prototype.populate;
    CategoryMenu.prototype.populate = function (...args) {
        const result = originalPopulate.apply(this, args);
        const variables = this.table && this.table.querySelector('.scratchCategoryId-variables');
        if (!variables) return result;

        const entry = document.createElement('div');
        entry.className = ENTRY_CLASS;
        entry.classList.toggle(OPEN_CLASS, isOpen);
        entry.textContent = 'Run order';
        entry.title = 'The order in which the sprites run their scripts';
        variables.parentNode.appendChild(entry);

        this.table.addEventListener('click', e => {
            if (entry.contains(e.target)) {
                const selected = ScratchBlocks.selected;
                // the Delete key must not reach a block hidden under the panel
                if (!isOpen && selected && selected.unselect) selected.unselect();
                setOpen(!isOpen);
            } else if (isOpen && e.target.closest('.scratchCategoryMenuItem')) {
                setOpen(false);
            }
        });
        return result;
    };
};

/**
 * Close the panel, e.g. because the code area jumps to a block.
 */
export const closeSpriteOrder = () => {
    if (isOpen && setOpen) setOpen(false);
};

/**
 * Called by the panel when it appears and disappears.
 * @param {boolean} open whether the panel is shown
 */
export const showSpriteOrderOpen = open => {
    isOpen = open;
    for (const entry of document.querySelectorAll(`.${ENTRY_CLASS}`)) entry.classList.toggle(OPEN_CLASS, open);
};
