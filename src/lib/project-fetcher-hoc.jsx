import React from "react";
import PropTypes from "prop-types";
import { intlShape, injectIntl } from "react-intl";
import bindAll from "lodash.bindall";
import { connect } from "react-redux";

import { setProjectUnchanged } from "../reducers/project-changed";
import {
    getIsFetchingDefault,
    getIsLoading,
    getIsShowingProject,
    onFetchedProjectData,
    projectError,
    requestNewProject,
} from "../reducers/project-state";
import { activateTab, BLOCKS_TAB_INDEX } from "../reducers/editor-tab";
import { setFileHandle } from "../reducers/tw";
import { setProjectTitle } from "../reducers/project-title";
import FileSystemAPI, { getProjectTitleFromFilename } from "./tw-filesystem-api";

import log from "./log";
import storage from "./storage";

import VM from "scratch-vm";
import * as progressMonitor from "../components/loader/tw-progress-monitor";

/* Higher Order Component that opens a project at the start: the default one, or the one a page address names in
 * ?project_url= (a file opened from Explorer). Also gets the default project for "New".
 * @param {React.Component} WrappedComponent component to receive projectData prop
 * @returns {React.Component} component with project loading behavior
 */
const ProjectFetcherHOC = function (WrappedComponent) {
    class ProjectFetcherComponent extends React.Component {
        constructor(props) {
            super(props);
            bindAll(this, ["fetchProject"]);
            storage.setTranslatorFunction(props.intl.formatMessage);
        }
        componentDidMount() {
            this.props.onRequestNewProject();
        }
        componentDidUpdate(prevProps) {
            // section 488: another load took over: the file of the one before it must not become this project's file
            const isReplaced = this.props.loadNumber !== prevProps.loadNumber;
            if (isReplaced) this.openedFileName = null;
            if (this.props.isFetchingDefault && (!prevProps.isFetchingDefault || isReplaced)) {
                this.fetchProject();
            }
            if (this.props.isShowingProject && !prevProps.isShowingProject) {
                this.props.onProjectUnchanged();
                // pm-desktop: a project opened from Explorer saves back to its file (see fetchProject)
                const openedFileName = this.openedFileName;
                this.openedFileName = null;
                if (openedFileName) {
                    this.props.onSetFileHandle(FileSystemAPI.desktopFileHandle(openedFileName));
                    const title = getProjectTitleFromFilename(openedFileName);
                    if (title) this.props.onSetProjectTitle(title);
                }
            }
            if (
                this.props.isShowingProject &&
                prevProps.isLoadingProject
            ) {
                this.props.onActivateTab(BLOCKS_TAB_INDEX);
            }
        }

        fetchProject() {
            const loadNumber = this.props.loadNumber;
            const isReplaced = () => this.props.loadNumber !== loadNumber;
            // tw: clear and stop the VM before fetching
            // these will also happen later after the project is fetched, but fetching may take a while and
            // the project shouldn't be running while fetching the new project
            this.props.vm.clear();
            this.props.vm.stop();

            let assetPromise;
            // In case running in node...
            let projectUrl =
                typeof URLSearchParams === "undefined"
                    ? null
                    : new URLSearchParams(location.search).get("project_url");
            if (projectUrl) {
                // PMDESKTOP_STAGE_PATCH: use project_url only once (section 18)
                try {
                    const pageUrl = new URL(location.href);
                    pageUrl.searchParams.delete("project_url");
                    history.replaceState(history.state, "", pageUrl.href);
                } catch (e) { /* keep the address as it is */ }
                if (
                    !projectUrl.startsWith("http:") &&
                    !projectUrl.startsWith("https:")
                ) {
                    projectUrl = `https://${projectUrl}`;
                }

                assetPromise = progressMonitor
                    .fetchWithProgress(projectUrl)
                    .then((r) => {
                        if (!r.ok) {
                            throw new Error(
                                `Request returned status ${r.status}`,
                            );
                        }
                        return r.arrayBuffer();
                    })
                    .then(async (buffer) => {
                        // pm-desktop: the file name of a project opened from Explorer, for Save (componentDidUpdate)
                        const openedFileName = window.PMDesktop && window.PMDesktop.openedFile ?
                            await window.PMDesktop.openedFile(projectUrl).catch(() => null) : null;
                        if (!isReplaced()) this.openedFileName = openedFileName;
                        return { data: buffer };
                    });
            } else {
                this.props.vm.pmNewProject = true; // PMDESKTOP_STAGE_PATCH: 60 FPS, 1920x1080 (section 21)
                assetPromise = storage.load(
                    storage.AssetType.Project,
                    "0", // the built-in default project (default-project/index.js)
                    storage.DataFormat.JSON,
                );
            }

            return assetPromise
                .then((projectAsset) => {
                    if (isReplaced()) return;
                    if (projectAsset) {
                        this.props.onFetchedProjectData(projectAsset.data);
                    } else {
                        throw new Error("Failed to load project.");
                    }
                })
                .catch((err) => {
                    if (isReplaced()) return;
                    this.props.onError(err);
                    log.error(err);
                });
        }
        render() {
            const {
                /* eslint-disable no-unused-vars */
                intl,
                isLoadingProject: isLoadingProjectProp,
                loadNumber,
                onActivateTab,
                onError: onErrorProp,
                onFetchedProjectData: onFetchedProjectDataProp,
                onProjectUnchanged,
                onSetFileHandle,
                onSetProjectTitle,
                onRequestNewProject,
                /* eslint-enable no-unused-vars */
                isFetchingDefault: isFetchingDefaultProp,
                ...componentProps
            } = this.props;
            return (
                <WrappedComponent
                    fetchingProject={isFetchingDefaultProp}
                    {...componentProps}
                />
            );
        }
    }
    ProjectFetcherComponent.propTypes = {
        intl: intlShape.isRequired,
        isFetchingDefault: PropTypes.bool,
        isLoadingProject: PropTypes.bool,
        isShowingProject: PropTypes.bool,
        loadNumber: PropTypes.number,
        onActivateTab: PropTypes.func,
        onError: PropTypes.func,
        onFetchedProjectData: PropTypes.func,
        onProjectUnchanged: PropTypes.func,
        onSetFileHandle: PropTypes.func,
        onSetProjectTitle: PropTypes.func,
        onRequestNewProject: PropTypes.func,
        vm: PropTypes.instanceOf(VM),
    };
    const mapStateToProps = (state) => ({
        isFetchingDefault: getIsFetchingDefault(
            state.scratchGui.projectState.loadingState,
        ),
        isLoadingProject: getIsLoading(
            state.scratchGui.projectState.loadingState,
        ),
        isShowingProject: getIsShowingProject(
            state.scratchGui.projectState.loadingState,
        ),
        loadNumber: state.scratchGui.projectState.loadNumber,
        vm: state.scratchGui.vm,
    });
    const mapDispatchToProps = (dispatch) => ({
        onActivateTab: (tab) => dispatch(activateTab(tab)),
        onError: (error) => dispatch(projectError(error)),
        onFetchedProjectData: (projectData) => dispatch(onFetchedProjectData(projectData)),
        onRequestNewProject: () => dispatch(requestNewProject()),
        onProjectUnchanged: () => dispatch(setProjectUnchanged()),
        onSetFileHandle: (fileHandle) => dispatch(setFileHandle(fileHandle)),
        onSetProjectTitle: (title) => dispatch(setProjectTitle(title)),
    });
    // Allow incoming props to override redux-provided props. Used to mock in tests.
    const mergeProps = (stateProps, dispatchProps, ownProps) =>
        Object.assign({}, stateProps, dispatchProps, ownProps);
    return injectIntl(
        connect(
            mapStateToProps,
            mapDispatchToProps,
            mergeProps,
        )(ProjectFetcherComponent),
    );
};

export { ProjectFetcherHOC as default };
