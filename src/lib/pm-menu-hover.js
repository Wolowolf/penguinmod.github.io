import {hasChoice} from './pm-menu-choices.js';

/**
 * Block menus open while the mouse is on them (section 524).
 * - Resting on or moving over a menu field opens its list; the list closes as soon as the mouse is on
 *   neither the field nor the list.
 * - A click on the field closes the open list; it opens again with another click, or when the mouse
 *   leaves the field and comes back.
 * - A list with nothing else to choose does not open (section 527).
 * Only for a real mouse: touch and pen open and close menus by tapping.
 * @param {object} B ScratchBlocks
 */
export default function patchMenuHover (B) {
    const Dropdown = B.FieldDropdown;
    const Drop = B.DropDownDiv;

    /** the field the mouse is on whose list was already opened (or deliberately not opened) this visit */
    let visited = null;
    /** the field whose list was open when the mouse button went down (the press itself closes every list) */
    let pressedOpen = null;

    const isTextBox = element => !!element &&
        (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.isContentEditable);

    /** what the mouse has to be on: a menu block fills its whole pill, any other menu is its own box */
    const targetOf = field => {
        const target = field.getClickTarget_();
        return target === field.fieldGroup_ || field.sourceBlock_.isShadow() ? target : field.fieldGroup_;
    };

    const openMenu = () => {
        const field = Drop.owner_;
        return field instanceof Dropdown && field.dropDownOpen_ && field.sourceBlock_ ? field : null;
    };

    // the field and the list, with any gap between them (a round field's corners, a taller block)
    const isOnMenu = (field, event) => {
        if (Drop.DIV_.contains(event.target)) return true;
        const {clientX: x, clientY: y} = event;
        const box = targetOf(field).getBoundingClientRect();
        const list = Drop.DIV_.getBoundingClientRect();
        const below = list.top >= box.top;
        return x >= box.left && x <= box.right &&
            y >= (below ? box.top : Math.min(box.top, list.bottom)) &&
            y <= (below ? Math.max(box.bottom, list.top) : box.bottom);
    };

    const closeMenu = () => {
        if (openMenu()) Drop.hideWithoutAnimation();
    };

    // capture: runs before the fields' own listeners, so an old list is gone before the next one opens
    window.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse' || event.buttons) return;
        const field = openMenu();
        if (field && !isOnMenu(field, event)) Drop.hideWithoutAnimation();
    }, true);
    // the list lies over the field (section 527): fading out, it would cover the newly chosen text
    const hide = Drop.hide;
    Drop.hide = function (...args) {
        return this.owner_ instanceof Dropdown ? this.hideWithoutAnimation() : hide.apply(this, args);
    };
    window.addEventListener('pointerdown', () => {
        pressedOpen = openMenu();
    }, true);
    document.documentElement.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse' && !event.buttons) closeMenu();
    });

    const mayOpen = field => {
        const block = field.sourceBlock_;
        if (!block || !block.workspace || block.workspace.isDragging() || !field.isCurrentlyEditable()) return false;
        // another pop-up (colour picker, number pad, reported value, right-click menu) stays until it is closed
        if (Drop.isVisible() && !(Drop.owner_ instanceof Dropdown)) return false;
        return !B.WidgetDiv.isVisible() || B.WidgetDiv.owner_ instanceof B.FieldTextInput;
    };

    const init = Dropdown.prototype.init;
    Dropdown.prototype.init = function (...args) {
        const isNew = !this.fieldGroup_;
        init.apply(this, args);
        if (!isNew || !this.fieldGroup_) return;
        const target = targetOf(this);
        // pointermove and not pointerenter: blocks scrolled under a resting mouse do not open their menus
        target.addEventListener('pointermove', event => {
            if (visited === this || event.pointerType !== 'mouse') return;
            if (event.buttons) {
                visited = this; // dragged here: opens at the next visit
                return;
            }
            if (!mayOpen(this)) return;
            visited = this;
            if (this.dropDownOpen_ || !hasChoice(this)) return;
            // whoever is typing somewhere keeps the keyboard
            Drop.pmKeepFocus = isTextBox(document.activeElement);
            B.Tooltip.hide();
            try {
                this.showEditor_();
            } finally {
                Drop.pmKeepFocus = false;
            }
        });
        target.addEventListener('pointerleave', () => {
            if (visited === this) visited = null;
        });
    };

    const doFieldClick = B.Gesture.prototype.doFieldClick_;
    B.Gesture.prototype.doFieldClick_ = function (...args) {
        if (this.startField_ instanceof Dropdown && this.startField_ === pressedOpen) {
            pressedOpen = null;
            closeMenu();
            this.bringBlockToFront_();
            return;
        }
        if (this.startField_ instanceof Dropdown && !hasChoice(this.startField_)) {
            this.bringBlockToFront_();
            return;
        }
        return doFieldClick.apply(this, args);
    };
}
