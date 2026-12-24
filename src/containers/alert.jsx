import React from 'react';
import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';
import VM from 'scratch-vm';
import SB3Downloader from './sb3-downloader.jsx';
import AlertComponent from '../components/alerts/alert.jsx';
import {manualUpdateProject} from '../reducers/project-state';
import {activateTab, BLOCKS_TAB_INDEX} from '../reducers/editor-tab';
import {setFullScreen} from '../reducers/mode';
import {showScript} from '../lib/pm-script-activity.js';

class Alert extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleOnCloseAlert',
            'handleShowScript'
        ]);
    }
    handleOnCloseAlert () {
        this.props.onCloseAlert(this.props.index);
    }
    // section 502: the script the alert is about, in the code area; the alert is done then
    handleShowScript () {
        const {script, vm} = this.props;
        this.handleOnCloseAlert();
        // (the sprite may have been deleted meanwhile)
        if (!vm.runtime.getTargetById(script.target)) return;
        this.props.onOpenCode();
        showScript(vm, script.target, script.block);
    }
    render () {
        const {
            closeButton,
            content,
            extensionName,
            index, // eslint-disable-line no-unused-vars
            level,
            iconSpinner,
            iconURL,
            message,
            onSaveNow,
            script,
            showDownload,
            showSaveNow
        } = this.props;
        return (
            <SB3Downloader>{(_, downloadProject) => (
                <AlertComponent
                    closeButton={closeButton}
                    content={content}
                    extensionName={extensionName}
                    iconSpinner={iconSpinner}
                    iconURL={iconURL}
                    level={level}
                    message={message}
                    showDownload={showDownload}
                    showSaveNow={showSaveNow}
                    onCloseAlert={this.handleOnCloseAlert}
                    onDownload={downloadProject}
                    onSaveNow={onSaveNow}
                    onShowScript={script ? this.handleShowScript : null}
                />
            )}</SB3Downloader>
        );
    }
}

const mapStateToProps = state => ({
    vm: state.scratchGui.vm
});

const mapDispatchToProps = dispatch => ({
    onOpenCode: () => {
        dispatch(setFullScreen(false));
        dispatch(activateTab(BLOCKS_TAB_INDEX));
    },
    onSaveNow: () => {
        dispatch(manualUpdateProject());
    }
});

Alert.propTypes = {
    closeButton: PropTypes.bool,
    content: PropTypes.element,
    extensionId: PropTypes.string,
    extensionName: PropTypes.string,
    iconSpinner: PropTypes.bool,
    iconURL: PropTypes.string,
    index: PropTypes.number,
    level: PropTypes.string.isRequired,
    message: PropTypes.string,
    onCloseAlert: PropTypes.func.isRequired,
    onOpenCode: PropTypes.func,
    onSaveNow: PropTypes.func,
    script: PropTypes.shape({
        target: PropTypes.string,
        block: PropTypes.string
    }),
    showDownload: PropTypes.bool,
    showSaveNow: PropTypes.bool,
    vm: PropTypes.instanceOf(VM)
};

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(Alert);
