import PropTypes from 'prop-types';
import React from 'react';
import bindAll from 'lodash.bindall';
import VM from 'scratch-vm';
import PaintEditor from '../lib/tw-scratch-paint';
import {inlineSvgFonts} from 'scratch-svg-renderer';
import ErrorBoundaryHOC from '../lib/error-boundary-hoc.jsx';
import {openFontsModal} from '../reducers/modals';

import {connect} from 'react-redux';
import {pmHitboxScore} from 'scratch-render/src/pm-hitbox-fit.js';

class PaintEditorWrapper extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleUpdateImage',
            'handleUpdateName',
            'handleUpdateFonts',
            'handleGetHitboxes',
            'handleUpdateHitboxes',
            'handleTraceHitbox'
        ]);
        this.state = {
            fonts: this.props.vm.runtime.fontManager.getFonts(),
            hitboxFitVersion: 0 // section 383: a thorough automatic hitbox fit of the open costume is done
        };
    }
    componentDidMount() {
        this.props.vm.runtime.fontManager.on('change', this.handleUpdateFonts);
        const fitter = this.props.vm.pmHitboxFitter;
        this.stopFitListener = fitter ? fitter.onFit(costume => {
            const target = this.props.vm.editingTarget;
            if (target && target.getCostumes()[this.props.selectedCostumeIndex] === costume) {
                this.setState(state => ({hitboxFitVersion: state.hitboxFitVersion + 1}));
            }
        }) : null;
    }
    shouldComponentUpdate(nextProps, nextState) {
        return this.props.imageId !== nextProps.imageId ||
            this.props.rtl !== nextProps.rtl ||
            this.props.name !== nextProps.name ||
            this.props.isDark !== nextProps.isDark ||
            this.props.customStageSize !== nextProps.customStageSize ||
            this.state.fonts !== nextState.fonts ||
            this.state.hitboxFitVersion !== nextState.hitboxFitVersion;
    }
    componentWillUnmount() {
        this.props.vm.runtime.fontManager.off('change', this.handleUpdateFonts);
        if (this.stopFitListener) this.stopFitListener();
    }
    handleUpdateFonts() {
        this.setState({
            fonts: this.props.vm.runtime.fontManager.getFonts()
        });
    }
    handleUpdateName (name) {
        this.props.vm.renameCostume(this.props.selectedCostumeIndex, name);
    }
    handleUpdateImage (isVector, image, rotationCenterX, rotationCenterY) {
        if (isVector) {
            this.props.vm.updateSvg(
                this.props.selectedCostumeIndex,
                image,
                rotationCenterX,
                rotationCenterY);
        } else {
            this.props.vm.updateBitmap(
                this.props.selectedCostumeIndex,
                image,
                rotationCenterX,
                rotationCenterY,
                2 /* bitmapResolution */);
        }
    }
    // Desktop fork (hitbox editor mode): the open costume's hitboxes (section 373's `costume.hitboxes`)
    handleGetHitboxes () {
        const target = this.props.vm.editingTarget;
        const costume = target && target.getCostumes()[this.props.selectedCostumeIndex];
        return costume ? costume.hitboxes : null;
    }
    handleUpdateHitboxes (shapes) {
        this.props.vm.setCostumeHitboxes(this.props.selectedCostumeIndex, shapes);
        // section 383: an automatic hitbox at another level takes its fit (at once when this session has it)
        if (this.props.vm.pmHitboxFitter) this.props.vm.pmHitboxFitter.scanSoon();
    }
    // The automatic hitbox (the costume's outline the renderer works out for touching) in hitbox units: stage units
    // at 100 % size around the rotation centre, y up. Empty while the sprite is hidden (no outline is worked out).
    handleTraceHitbox (level) {
        // Desktop fork (sections 379, 381, 383): the costume's automatic hitbox at this level, as shapes: the thorough
        // fit when it is done, else (section 389) the best set its search has found so far and how far it is (the
        // fitter starts on this costume first); the quick fit only where the editor cannot search (no workers)
        const vm = this.props.vm;
        const target = vm.editingTarget;
        if (!vm.renderer || !target || typeof target.drawableID !== 'number') return [];
        const costume = target.getCostumes()[this.props.selectedCostumeIndex];
        const thorough = costume && vm.pmHitboxFitter ? vm.pmHitboxFitter.shapesFor(costume, level) : null;
        return thorough || vm.renderer.pmTrace(target.drawableID, level);
    }
    render () {
        if (!this.props.imageId) return null;
        const {
            selectedCostumeIndex,
            vm,
            ...componentProps
        } = this.props;

        return (
            <PaintEditor
                {...componentProps}
                image={vm.getCostume(selectedCostumeIndex)}
                onUpdateImage={this.handleUpdateImage}
                onUpdateName={this.handleUpdateName}
                onGetHitboxes={vm.editingTarget && vm.editingTarget.isStage ? null : this.handleGetHitboxes}
                onUpdateHitboxes={this.handleUpdateHitboxes}
                onTraceHitbox={this.handleTraceHitbox}
                hitboxScore={pmHitboxScore}
                hitboxFitVersion={this.state.hitboxFitVersion}
                fontInlineFn={inlineSvgFonts}
                theme={this.props.isDark ? 'dark' : 'light'}
                customFonts={this.state.fonts}
                width={this.props.customStageSize.width}
                height={this.props.customStageSize.height}
            />
        );
    }
}

PaintEditorWrapper.propTypes = {
    customStageSize: PropTypes.shape({
        width: PropTypes.width,
        height: PropTypes.number
    }),
    onManageFonts: PropTypes.func.isRequired,
    imageFormat: PropTypes.string.isRequired,
    imageId: PropTypes.string.isRequired,
    isDark: PropTypes.bool,
    name: PropTypes.string,
    rotationCenterX: PropTypes.number,
    rotationCenterY: PropTypes.number,
    rtl: PropTypes.bool,
    selectedCostumeIndex: PropTypes.number.isRequired,
    vm: PropTypes.instanceOf(VM)
};

const mapStateToProps = (state, {selectedCostumeIndex}) => {
    const targetId = state.scratchGui.vm.editingTarget.id;
    const sprite = state.scratchGui.vm.editingTarget.sprite;
    // Make sure the costume index doesn't go out of range.
    const index = selectedCostumeIndex < sprite.costumes.length ?
        selectedCostumeIndex : sprite.costumes.length - 1;
    const costume = state.scratchGui.vm.editingTarget.sprite.costumes[index];
    return {
        customStageSize: state.scratchGui.customStageSize,
        name: costume && costume.name,
        rotationCenterX: costume && costume.rotationCenterX,
        rotationCenterY: costume && costume.rotationCenterY,
        imageFormat: costume && costume.dataFormat,
        imageId: targetId && `${targetId}${costume.skinId}`,
        rtl: state.locales.isRtl,
        selectedCostumeIndex: index,
        vm: state.scratchGui.vm,
        zoomLevelId: targetId
    };
};

const mapDispatchToProps = dispatch => ({
    onManageFonts: () => dispatch(openFontsModal())
});

export default ErrorBoundaryHOC('paint')(connect(
    mapStateToProps,
    mapDispatchToProps
)(PaintEditorWrapper));
