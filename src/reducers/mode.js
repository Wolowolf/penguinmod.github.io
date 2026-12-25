const SET_FULL_SCREEN = 'scratch-gui/mode/SET_FULL_SCREEN';

const initialState = {
    isFullScreen: false
};

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case SET_FULL_SCREEN:
        return Object.assign({}, state, {
            isFullScreen: action.isFullScreen
        });
    default:
        return state;
    }
};

const setFullScreen = function (isFullScreen) {
    return {
        type: SET_FULL_SCREEN,
        isFullScreen: isFullScreen
    };
};

export {
    reducer as default,
    initialState as modeInitialState,
    setFullScreen
};
