// PenguinMod Desktop (patches/stage-layout.js section 21): replaces upstream's
// src/containers/tw-settings-modal.jsx. High quality pen, infinite clones, no
// miscellaneous limits and dangerous optimizations are always on (in the VM) and interpolation is
// removed, so their switches are gone; FPS is a number box and the stage size has no presets.
import PropTypes from 'prop-types';
import React from 'react';
import {injectIntl, intlShape} from 'react-intl';
import bindAll from 'lodash.bindall';
import {connect} from 'react-redux';
import {closeSettingsModal} from '../reducers/modals';
import SettingsModalComponent from '../components/tw-settings-modal/settings-modal.jsx';

class UsernameModal extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleFramerateChange',
            'handleFollowScreenChange',
            'handleInterpolationChange',
            'handleWarpTimerChange',
            'handleStageSizeChange',
            'handleDisableOffscreenRenderingChange',
            'handleDisableDirectionClamping'
        ]);
    }
    // section 508: the settings are saved with the project, so it now has unsaved changes
    markChanged () {
        this.props.vm.runtime.emitProjectChanged();
    }
    handleFramerateChange (value) {
        const framerate = Number(value);
        // 1 to 250 times per second (the VM caps it at 250 too); anything else is ignored
        if (framerate >= 1) {
            this.props.vm.setFramerate(Math.min(250, framerate));
            this.markChanged();
        }
    }
    handleFollowScreenChange (e) {
        this.props.vm.setFramerate(e.target.checked ? 0 : 30);
        this.markChanged();
    }
    handleInterpolationChange (e) {
        this.props.vm.setInterpolation(e.target.checked);
        this.markChanged();
    }
    handleDisableOffscreenRenderingChange (e) {
        this.props.vm.setRuntimeOptions({
            disableOffscreenRendering: e.target.checked
        });
        this.markChanged();
    }
    handleDisableDirectionClamping (e) {
        this.props.vm.setRuntimeOptions({
            disableDirectionClamping: e.target.checked
        });
        this.markChanged();
    }
    handleWarpTimerChange (e) {
        this.props.vm.setCompilerOptions({
            warpTimer: e.target.checked
        });
        this.markChanged();
    }
    handleStageSizeChange (width, height) {
        this.props.vm.setStageSize(width, height);
        this.markChanged();
    }
    render () {
        const {
            /* eslint-disable no-unused-vars */
            onClose,
            vm,
            /* eslint-enable no-unused-vars */
            ...props
        } = this.props;
        return (
            <SettingsModalComponent
                onClose={this.props.onClose}
                onFramerateChange={this.handleFramerateChange}
                onFollowScreenChange={this.handleFollowScreenChange}
                onInterpolationChange={this.handleInterpolationChange}
                onDisableOffscreenRenderingChange={this.handleDisableOffscreenRenderingChange}
                onDisableDirectionClamping={this.handleDisableDirectionClamping}
                onWarpTimerChange={this.handleWarpTimerChange}
                onStageSizeChange={this.handleStageSizeChange}
                stageWidth={this.props.customStageSize.width}
                stageHeight={this.props.customStageSize.height}
                {...props}
            />
        );
    }
}

UsernameModal.propTypes = {
    intl: intlShape,
    onClose: PropTypes.func,
    vm: PropTypes.shape({
        setFramerate: PropTypes.func,
        setInterpolation: PropTypes.func,
        setCompilerOptions: PropTypes.func,
        setRuntimeOptions: PropTypes.func,
        setStageSize: PropTypes.func,
        runtime: PropTypes.shape({
            emitProjectChanged: PropTypes.func
        })
    }),
    isEmbedded: PropTypes.bool,
    framerate: PropTypes.number,
    interpolation: PropTypes.bool,
    disableOffscreenRendering: PropTypes.bool,
    disableDirectionClamping: PropTypes.bool,
    warpTimer: PropTypes.bool,
    customStageSize: PropTypes.shape({
        width: PropTypes.number,
        height: PropTypes.number
    })
};

const mapStateToProps = state => ({
    vm: state.scratchGui.vm,
    isEmbedded: state.scratchGui.mode.isEmbedded,
    framerate: state.scratchGui.tw.framerate,
    interpolation: state.scratchGui.tw.interpolation,
    disableOffscreenRendering: state.scratchGui.tw.runtimeOptions.disableOffscreenRendering,
    disableDirectionClamping: state.scratchGui.tw.runtimeOptions.disableDirectionClamping,
    warpTimer: state.scratchGui.tw.compilerOptions.warpTimer,
    customStageSize: state.scratchGui.customStageSize
});

const mapDispatchToProps = dispatch => ({
    onClose: () => dispatch(closeSettingsModal())
});

export default injectIntl(connect(
    mapStateToProps,
    mapDispatchToProps
)(UsernameModal));
