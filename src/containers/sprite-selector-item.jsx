import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';

import {setHoveredSprite} from '../reducers/hovered-target';
import {updateAssetDrag} from '../reducers/asset-drag';
import VM from 'scratch-vm';
import getCostumeUrl from '../lib/get-costume-url';
import DragRecognizer from '../lib/drag-recognizer';
import {getEventXY} from '../lib/touch-utils';
import {moveSpriteLayer} from '../lib/sprite-layers.js';
import {registerTile, toggleMute, unregisterTile} from '../lib/pm-script-activity.js';

import SpriteSelectorItemComponent from '../components/sprite-selector-item/sprite-selector-item.jsx';

class SpriteSelectorItem extends React.PureComponent {
    constructor (props) {
        super(props);
        bindAll(this, [
            'getCostumeData',
            'setRef',
            'handleClick',
            'handleDelete',
            'handleDuplicate',
            'handleExport',
            'handleRename',
            'handleMouseEnter',
            'handleMouseLeave',
            'handleMouseDown',
            'handleDragEnd',
            'handleDrag',
            'handleTouchEnd',
            'handleNameSubmit',
            'handleToggleVisible',
            'handleToggleMute',
            'handleCostumePrev',
            'handleCostumeNext',
            'handleLayerUp',
            'handleLayerDown',
            'registerActivity'
        ]);

        this.dragRecognizer = new DragRecognizer({
            onDrag: this.handleDrag,
            onDragEnd: this.handleDragEnd
        });
    }
    componentDidMount () {
        document.addEventListener('touchend', this.handleTouchEnd);
    }
    componentDidUpdate (prevProps) {
        // section 360: the tile shows what this sprite's scripts do
        if (prevProps.id !== this.props.id && this.ref) {
            unregisterTile(prevProps.id, this.ref);
            this.registerActivity();
        }
    }
    componentWillUnmount () {
        document.removeEventListener('touchend', this.handleTouchEnd);
        if (this.ref) unregisterTile(this.props.id, this.ref);
        this.dragRecognizer.reset();
    }
    getCostumeData () {
        if (this.props.costumeURL) return this.props.costumeURL;
        if (!this.props.asset) return null;

        return getCostumeUrl(this.props.asset);
    }
    handleDragEnd () {
        if (this.props.dragging) {
            this.props.onDrag({
                img: null,
                currentOffset: null,
                dragging: false,
                dragType: null,
                index: null
            });
        }
        setTimeout(() => {
            this.noClick = false;
        });
    }
    handleDrag (currentOffset) {
        this.props.onDrag({
            img: this.getCostumeData(),
            currentOffset: currentOffset,
            dragging: true,
            dragType: this.props.dragType,
            index: this.props.index,
            payload: this.props.dragPayload
        });
        this.noClick = true;
    }
    handleTouchEnd (e) {
        const {x, y} = getEventXY(e);
        const {top, left, bottom, right} = this.ref.getBoundingClientRect();
        if (x >= left && x <= right && y >= top && y <= bottom) {
            this.handleMouseEnter();
        }
    }
    handleMouseDown (e) {
        this.dragRecognizer.start(e);
    }
    handleClick (e) {
        e.preventDefault();
        if (!this.noClick) {
            this.props.onClick(this.props.id);
        }
    }
    handleDelete (e) {
        e.stopPropagation(); // To prevent from bubbling back to handleClick
        this.props.onDeleteButtonClick(this.props.id);
    }
    handleDuplicate (e) {
        e.stopPropagation(); // To prevent from bubbling back to handleClick
        this.props.onDuplicateButtonClick(this.props.id);
    }
    handleExport (e) {
        e.stopPropagation();
        this.props.onExportButtonClick(this.props.id);
    }
    handleRename (e) {
        e.stopPropagation();
        this.props.onRenameButtonClick(this.props.id);
    }
    handleNameSubmit (name) {
        this.props.vm.renameSprite(this.props.id, name);
    }
    handleToggleVisible (e) {
        e.stopPropagation(); // a click on the eye does not select the sprite
        const target = this.props.vm.runtime.getTargetById(this.props.id);
        if (target) target.setVisible(!target.visible);
    }
    handleToggleMute (e) {
        e.stopPropagation(); // section 361: a click on the speaker does not select the sprite
        toggleMute(this.props.id);
    }
    // section 357: the tile's costume and layer arrows; a click does not select the sprite
    switchCostume (e, step) {
        e.stopPropagation();
        const target = this.props.vm.runtime.getTargetById(this.props.id);
        const count = target ? target.sprite.costumes.length : 0;
        if (count < 2) return;
        target.setCostume((target.currentCostume + step + count) % count);
        this.props.vm.emitTargetsUpdate();
    }
    handleCostumePrev (e) {
        this.switchCostume(e, -1);
    }
    handleCostumeNext (e) {
        this.switchCostume(e, 1);
    }
    handleLayerUp (e) {
        e.stopPropagation();
        moveSpriteLayer(this.props.vm, this.props.id, 1);
    }
    handleLayerDown (e) {
        e.stopPropagation();
        moveSpriteLayer(this.props.vm, this.props.id, -1);
    }
    handleMouseLeave () {
        this.props.dispatchSetHoveredSprite(null);
    }
    handleMouseEnter () {
        this.props.dispatchSetHoveredSprite(this.props.id);
    }
    setRef (component) {
        // Access the DOM node using .elem because it is going through ContextMenuTrigger
        const elem = component && component.elem;
        if (elem === this.ref) return;
        if (this.ref) unregisterTile(this.props.id, this.ref);
        this.ref = elem;
        this.registerActivity();
    }
    registerActivity () {
        // section 360: sprite tiles under the stage only (not costumes, sounds, backpack or folder tiles)
        if (this.ref && this.props.spriteControls && typeof this.props.id === 'string') {
            registerTile(this.props.id, this.ref);
        }
    }
    render () {
        const {
            /* eslint-disable no-unused-vars */
            asset,
            id,
            index,
            onClick,
            onDeleteButtonClick,
            onDuplicateButtonClick,
            onExportButtonClick,
            onRenameButtonClick,
            dragPayload,
            receivedBlocks,
            costumeURL,
            spriteControls,
            vm,
            /* eslint-enable no-unused-vars */
            ...props
        } = this.props;
        // a folder tile (folders addon) has an object id and no costume or layer controls
        const isSprite = typeof id === 'string';
        return (
            <SpriteSelectorItemComponent
                componentRef={this.setRef}
                costumeURL={this.getCostumeData()}
                preventContextMenu={this.dragRecognizer.gestureInProgress()}
                onClick={this.handleClick}
                onDeleteButtonClick={onDeleteButtonClick ? this.handleDelete : null}
                onDuplicateButtonClick={onDuplicateButtonClick ? this.handleDuplicate : null}
                onExportButtonClick={onExportButtonClick ? this.handleExport : null}
                onRenameButtonClick={onRenameButtonClick ? this.handleRename : null}
                onMouseDown={this.handleMouseDown}
                onMouseEnter={this.handleMouseEnter}
                onMouseLeave={this.handleMouseLeave}
                onNameSubmit={spriteControls ? this.handleNameSubmit : null}
                onToggleVisible={spriteControls ? this.handleToggleVisible : null}
                onCostumeNext={spriteControls && isSprite ? this.handleCostumeNext : null}
                onCostumePrev={spriteControls && isSprite ? this.handleCostumePrev : null}
                onLayerDown={spriteControls && isSprite ? this.handleLayerDown : null}
                onLayerUp={spriteControls && isSprite ? this.handleLayerUp : null}
                onToggleMute={spriteControls && isSprite ? this.handleToggleMute : null}
                {...props}
            />
        );
    }
}

SpriteSelectorItem.propTypes = {
    // eslint-disable-next-line react/forbid-prop-types
    asset: PropTypes.any,
    costumeURL: PropTypes.string,
    dispatchSetHoveredSprite: PropTypes.func.isRequired,
    // eslint-disable-next-line react/forbid-prop-types
    dragPayload: PropTypes.any,
    dragType: PropTypes.string,
    dragging: PropTypes.bool,
    // eslint-disable-next-line react/forbid-prop-types
    id: PropTypes.any,
    index: PropTypes.number,
    // eslint-disable-next-line react/forbid-prop-types
    name: PropTypes.any,
    onClick: PropTypes.func,
    onDeleteButtonClick: PropTypes.func,
    onRenameButtonClick: PropTypes.func,
    onDrag: PropTypes.func.isRequired,
    onDuplicateButtonClick: PropTypes.func,
    onExportButtonClick: PropTypes.func,
    receivedBlocks: PropTypes.bool.isRequired,
    selected: PropTypes.bool,
    spriteControls: PropTypes.bool,
    vm: PropTypes.instanceOf(VM).isRequired
};

const mapStateToProps = (state, {id}) => ({
    dragging: state.scratchGui.assetDrag.dragging,
    receivedBlocks: state.scratchGui.hoveredTarget.receivedBlocks &&
            state.scratchGui.hoveredTarget.sprite === id,
    vm: state.scratchGui.vm
});
const mapDispatchToProps = dispatch => ({
    dispatchSetHoveredSprite: spriteId => {
        dispatch(setHoveredSprite(spriteId));
    },
    onDrag: data => dispatch(updateAssetDrag(data))
});

const ConnectedComponent = connect(
    mapStateToProps,
    mapDispatchToProps
)(SpriteSelectorItem);

export default ConnectedComponent;
