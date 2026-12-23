import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';
import VM from 'scratch-vm';

import SpriteOrderComponent from '../components/sprite-order/sprite-order.jsx';
import DragConstants from '../lib/drag-constants';
import {showSpriteOrderOpen} from '../lib/pm-sprite-order-menu.js';

// a sprite in a folder is called "folder//name" (folders addon); its tile shows only the name
const withoutFolder = name => {
    const at = name.indexOf('//');
    return at > 0 ? name.slice(at + 2) : name;
};

// Desktop fork (section 485): the panel that shows and changes the order in which the sprites run their scripts
class SpriteOrder extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, ['handleDrop', 'handleSelectSprite']);
    }
    componentDidMount () {
        showSpriteOrderOpen(true);
    }
    componentWillUnmount () {
        showSpriteOrderOpen(false);
    }
    handleDrop ({dragType, index, newIndex, payload}) {
        if (dragType !== DragConstants.SPRITE_ORDER) return;
        // the sprite may have been deleted, or another one added, during the drag
        const sprite = this.props.vm.runtime.getRunOrder()[index];
        if (sprite && sprite.id === payload) this.props.vm.reorderRunOrder(index, newIndex);
    }
    handleSelectSprite (id) {
        this.props.vm.setEditingTarget(id);
    }
    render () {
        const {editingTarget, sprites, vm} = this.props;
        const items = vm.runtime.getRunOrder()
            .map(target => sprites[target.id])
            .filter(sprite => sprite)
            .map(sprite => ({...sprite, name: withoutFolder(sprite.name)}));
        return (
            <SpriteOrderComponent
                items={items}
                selectedId={editingTarget}
                onDrop={this.handleDrop}
                onSelectSprite={this.handleSelectSprite}
            />
        );
    }
}

SpriteOrder.propTypes = {
    editingTarget: PropTypes.string,
    sprites: PropTypes.objectOf(PropTypes.object).isRequired,
    vm: PropTypes.instanceOf(VM).isRequired
};

const mapStateToProps = state => ({
    editingTarget: state.scratchGui.targets.editingTarget,
    // a new object at every change of the sprites or their order
    sprites: state.scratchGui.targets.sprites
});

export default connect(mapStateToProps)(SpriteOrder);
