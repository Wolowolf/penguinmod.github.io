import keyMirror from 'keymirror';

const DONE_FETCHING_DEFAULT = 'scratch-gui/project-state/DONE_FETCHING_DEFAULT';
const DONE_LOADING_VM = 'scratch-gui/project-state/DONE_LOADING_VM';
const RETURN_TO_SHOWING = 'scratch-gui/project-state/RETURN_TO_SHOWING';
const START_ERROR = 'scratch-gui/project-state/START_ERROR';
const START_FETCHING_NEW = 'scratch-gui/project-state/START_FETCHING_NEW';
const START_LOADING_VM_FILE_UPLOAD = 'scratch-gui/project-state/START_LOADING_VM_FILE_UPLOAD';
const START_OVER = 'scratch-gui/project-state/START_OVER';

const LoadingState = keyMirror({
    NOT_LOADED: null,
    ERROR: null,
    FETCHING_NEW_DEFAULT: null,
    LOADING_VM_FILE_UPLOAD: null,
    LOADING_VM_NEW_DEFAULT: null,
    SHOWING: null
});

const LoadingStates = Object.keys(LoadingState);

const getIsFetchingDefault = loadingState => (
    loadingState === LoadingState.FETCHING_NEW_DEFAULT
);
const getIsLoadingDefault = loadingState => (
    loadingState === LoadingState.LOADING_VM_NEW_DEFAULT
);
const getIsLoading = loadingState => (
    loadingState === LoadingState.LOADING_VM_FILE_UPLOAD ||
    loadingState === LoadingState.LOADING_VM_NEW_DEFAULT
);
const getIsLoadingUpload = loadingState => (
    loadingState === LoadingState.LOADING_VM_FILE_UPLOAD
);
const getIsAnyCreatingNewState = loadingState => (
    loadingState === LoadingState.FETCHING_NEW_DEFAULT ||
    loadingState === LoadingState.LOADING_VM_NEW_DEFAULT
);
const getIsShowingProject = loadingState => (
    loadingState === LoadingState.SHOWING
);
const getIsError = loadingState => (
    loadingState === LoadingState.ERROR
);

const initialState = {
    error: null,
    projectData: null,
    loadingState: LoadingState.NOT_LOADED,
    // Desktop fork (section 488): goes up with every load that may replace one still running; a load whose number is no
    // longer this one leaves the loading state alone when it ends
    loadNumber: 0
};

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;

    switch (action.type) {
    case DONE_FETCHING_DEFAULT:
        if (state.loadingState === LoadingState.FETCHING_NEW_DEFAULT) {
            return Object.assign({}, state, {
                loadingState: LoadingState.LOADING_VM_NEW_DEFAULT,
                projectData: action.projectData
            });
        }
        return state;
    case DONE_LOADING_VM:
        if (getIsLoading(state.loadingState)) {
            return Object.assign({}, state, {
                loadingState: LoadingState.SHOWING
            });
        }
        return state;
    case RETURN_TO_SHOWING:
        return Object.assign({}, state, {
            loadingState: LoadingState.SHOWING
        });
    case START_FETCHING_NEW:
        if (state.loadingState === LoadingState.NOT_LOADED || state.loadingState === LoadingState.SHOWING) {
            return Object.assign({}, state, {
                loadingState: LoadingState.FETCHING_NEW_DEFAULT
            });
        }
        return state;
    case START_LOADING_VM_FILE_UPLOAD:
        // Desktop fork (section 488): also while a project is on its way; opening another file replaces it
        if (state.loadingState !== LoadingState.ERROR) {
            return Object.assign({}, state, {
                loadingState: LoadingState.LOADING_VM_FILE_UPLOAD,
                loadNumber: state.loadNumber + 1
            });
        }
        return state;
    case START_OVER:
        return Object.assign({}, state, {
            loadingState: LoadingState.FETCHING_NEW_DEFAULT,
            loadNumber: state.loadNumber + 1
        });
    case START_ERROR:
        // fatal errors: there's no correct editor state for us to show
        if (getIsAnyCreatingNewState(state.loadingState)) {
            return Object.assign({}, state, {
                loadingState: LoadingState.ERROR,
                error: action.error
            });
        }
        return state;
    default:
        return state;
    }
};

const onFetchedProjectData = projectData => ({
    type: DONE_FETCHING_DEFAULT,
    projectData: projectData
});

const onLoadedProject = (loadingState, success) => {
    if (success) return {type: DONE_LOADING_VM};
    // failed to load the default project: show the error
    if (loadingState === LoadingState.LOADING_VM_NEW_DEFAULT) return {type: START_ERROR};
    // failed to load a file: just keep showing the current project
    return {type: RETURN_TO_SHOWING};
};

const projectError = error => ({
    type: START_ERROR,
    error: error
});

const requestNewProject = () => ({
    type: START_FETCHING_NEW
});

const requestProjectUpload = () => ({
    type: START_LOADING_VM_FILE_UPLOAD
});

// Desktop fork (section 488): open a new project in place of one that is loading or failed to load
const startOver = () => ({
    type: START_OVER
});

export {
    reducer as default,
    initialState as projectStateInitialState,
    LoadingState,
    LoadingStates,
    getIsAnyCreatingNewState,
    getIsError,
    getIsFetchingDefault,
    getIsLoading,
    getIsLoadingDefault,
    getIsLoadingUpload,
    getIsShowingProject,
    onFetchedProjectData,
    onLoadedProject,
    projectError,
    requestNewProject,
    requestProjectUpload,
    startOver
};
