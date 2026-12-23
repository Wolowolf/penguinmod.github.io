const ACTIVATE_TAB = 'scratch-gui/navigation/ACTIVATE_TAB';
const SET_SPRITE_ORDER_OPEN = 'scratch-gui/navigation/SET_SPRITE_ORDER_OPEN';

// Constants use numbers to make it easier to work with react-tabs
const BLOCKS_TAB_INDEX = 0;
const COSTUMES_TAB_INDEX = 1;
const SOUNDS_TAB_INDEX = 2;
const VARIABLES_TAB_INDEX = 3;
const FILES_TAB_INDEX = 4;

const initialState = {
    activeTabIndex: BLOCKS_TAB_INDEX,
    // section 485: the sprite order panel covers the code area
    spriteOrderOpen: false
};

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case ACTIVATE_TAB:
        return Object.assign({}, state, {
            activeTabIndex: action.activeTabIndex,
            spriteOrderOpen: false
        });
    case SET_SPRITE_ORDER_OPEN:
        return Object.assign({}, state, {
            spriteOrderOpen: action.open
        });
    default:
        return state;
    }
};

const activateTab = function (tab) {
    return {
        type: ACTIVATE_TAB,
        activeTabIndex: tab
    };
};

const setSpriteOrderOpen = open => ({
    type: SET_SPRITE_ORDER_OPEN,
    open
});

export {
    reducer as default,
    initialState as editorTabInitialState,
    activateTab,
    setSpriteOrderOpen,
    BLOCKS_TAB_INDEX,
    COSTUMES_TAB_INDEX,
    SOUNDS_TAB_INDEX,
    VARIABLES_TAB_INDEX,
    FILES_TAB_INDEX
};
