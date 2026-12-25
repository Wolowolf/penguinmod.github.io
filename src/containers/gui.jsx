import PropTypes from "prop-types";
import React from "react";
import { compose } from "redux";
import { connect } from "react-redux";
import ReactModal from "react-modal";
import VM from "scratch-vm";
import { injectIntl, intlShape } from "react-intl";

import ErrorBoundaryHOC from "../lib/error-boundary-hoc.jsx";
import { getIsAnyCreatingNewState, getIsError } from "../reducers/project-state";
import {
    activateTab,
    BLOCKS_TAB_INDEX,
    COSTUMES_TAB_INDEX,
    SOUNDS_TAB_INDEX,
    VARIABLES_TAB_INDEX,
    RUN_ORDER_TAB_INDEX,
} from "../reducers/editor-tab";

import {
    closeCostumeLibrary,
    closeBackdropLibrary,
    openExtensionLibrary,
} from "../reducers/modals";

import FontLoaderHOC from "../lib/font-loader-hoc.jsx";
import LocalizationHOC from "../lib/localization-hoc.jsx";
import SBFileUploaderHOC from "../lib/sb-file-uploader-hoc.jsx";
import ProjectFetcherHOC from "../lib/project-fetcher-hoc.jsx";
import TitledHOC from "../lib/titled-hoc.jsx";
import UnsavedChangesHOC from "../lib/pm-unsaved-changes-hoc.jsx";
import vmListenerHOC from "../lib/vm-listener-hoc.jsx";
import vmManagerHOC from "../lib/vm-manager-hoc.jsx";
import TWFullScreenResizerHOC from "../lib/tw-fullscreen-resizer-hoc.jsx";

import startOver from "../lib/pm-start-over";

import GUIComponent from "../components/gui/gui.jsx";

class GUI extends React.Component {
    render() {
        if (this.props.isError) {
            console.log("the below error was caught by the gui");
            throw this.props.error;
        }
        const {
            /* eslint-disable no-unused-vars */
            error,
            isError,
            /* eslint-enable no-unused-vars */
            children,
            fetchingProject,
            isLoading,
            loadingStateVisible,
            onStartOver,
            ...componentProps
        } = this.props;
        return (
            <>
                <GUIComponent
                    loading={
                        fetchingProject || isLoading || loadingStateVisible
                    }
                    onCancelLoading={() => onStartOver(this.props.vm)}
                    {...componentProps}
                >
                    {children}
                </GUIComponent>
            </>
        );
    }
}

GUI.propTypes = {
    children: PropTypes.node,
    error: PropTypes.oneOfType([PropTypes.object, PropTypes.string]),
    fetchingProject: PropTypes.bool,
    intl: intlShape,
    isError: PropTypes.bool,
    isFullScreen: PropTypes.bool,
    isLoading: PropTypes.bool,
    loadingStateVisible: PropTypes.bool,
    onStartOver: PropTypes.func,
    vm: PropTypes.instanceOf(VM).isRequired,
};

const mapStateToProps = (state) => {
    const loadingState = state.scratchGui.projectState.loadingState;
    return {
        activeTabIndex: state.scratchGui.editorTab.activeTabIndex,
        alertsVisible: state.scratchGui.alerts.visible,
        backdropLibraryVisible: state.scratchGui.modals.backdropLibrary,
        blocksTabVisible:
            state.scratchGui.editorTab.activeTabIndex === BLOCKS_TAB_INDEX,
        customStageSize: state.scratchGui.customStageSize,
        costumeLibraryVisible: state.scratchGui.modals.costumeLibrary,
        costumesTabVisible:
            state.scratchGui.editorTab.activeTabIndex === COSTUMES_TAB_INDEX,
        error: state.scratchGui.projectState.error,
        isCreating: getIsAnyCreatingNewState(loadingState),
        isError: getIsError(loadingState),
        isFullScreen: state.scratchGui.mode.isFullScreen,
        loadingStateVisible: state.scratchGui.modals.loadingProject,
        soundsTabVisible:
            state.scratchGui.editorTab.activeTabIndex === SOUNDS_TAB_INDEX,
        variablesTabVisible:
            state.scratchGui.editorTab.activeTabIndex === VARIABLES_TAB_INDEX,
        runOrderTabVisible:
            state.scratchGui.editorTab.activeTabIndex === RUN_ORDER_TAB_INDEX,
        targetIsStage:
            state.scratchGui.targets.stage &&
            state.scratchGui.targets.stage.id ===
                state.scratchGui.targets.editingTarget,
        settingsModalVisible: state.scratchGui.modals.settingsModal,
        fontsModalVisible: state.scratchGui.modals.fontsModal,
        profilerModalVisible: state.scratchGui.modals.profilerModal,
        vm: state.scratchGui.vm,
    };
};

const mapDispatchToProps = (dispatch) => ({
    onExtensionButtonClick: () => dispatch(openExtensionLibrary()),
    onActivateTab: (tab) => dispatch(activateTab(tab)),
    onActivateCostumesTab: () => dispatch(activateTab(COSTUMES_TAB_INDEX)),
    onActivateSoundsTab: () => dispatch(activateTab(SOUNDS_TAB_INDEX)),
    onActivateVariablesTab: () => dispatch(activateTab(VARIABLES_TAB_INDEX)),
    onActivateRunOrderTab: () => dispatch(activateTab(RUN_ORDER_TAB_INDEX)),
    onRequestCloseBackdropLibrary: () => dispatch(closeBackdropLibrary()),
    onRequestCloseCostumeLibrary: () => dispatch(closeCostumeLibrary()),
    onStartOver: (vm) => startOver(dispatch, vm),
});

const ConnectedGUI = injectIntl(
    connect(mapStateToProps, mapDispatchToProps)(GUI),
);

// note that redux's 'compose' function is just being used as a general utility to make
// the hierarchy of HOC constructor calls clearer here; it has nothing to do with redux's
// ability to compose reducers.
const WrappedGui = compose(
    LocalizationHOC,
    ErrorBoundaryHOC("Top Level App"),
    FontLoaderHOC,
    ProjectFetcherHOC,
    TitledHOC,
    UnsavedChangesHOC,
    vmListenerHOC,
    vmManagerHOC,
    SBFileUploaderHOC,
    TWFullScreenResizerHOC,
)(ConnectedGUI);

WrappedGui.setAppElement = ReactModal.setAppElement;
export default WrappedGui;
