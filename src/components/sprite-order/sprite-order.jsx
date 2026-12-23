import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {FormattedMessage} from 'react-intl';

import DragConstants from '../../lib/drag-constants';
import SortableHOC from '../../lib/sortable-hoc.jsx';
import SortableAsset from '../asset-panel/sortable-asset.jsx';
import ThrottledSpriteSelectorItem from '../sprite-selector/throttled-sprite-item.js';

import styles from './sprite-order.css';

const SpriteOrder = ({
    containerRef,
    draggingIndex,
    draggingType,
    items,
    onAddSortable,
    onRemoveSortable,
    onSelectSprite,
    ordering,
    selectedId
}) => {
    const isOrderDrag = draggingType === DragConstants.SPRITE_ORDER;
    return (
        <div className={styles.panel}>
            <div className={styles.note}>
                <FormattedMessage
                    defaultMessage="Scripts run sprite by sprite, row by row from the top left. The stage runs last."
                    description="Explains the order of the sprites in the run order panel"
                    id="pm.spriteOrder.note"
                />
            </div>
            <div
                className={styles.scroll}
                ref={containerRef}
            >
                <div className={styles.grid}>
                    {items.map((sprite, index) => {
                        const place = isOrderDrag ? ordering.indexOf(index) : index;
                        return (
                            <SortableAsset
                                className={classNames(styles.cell, {
                                    [styles.placeholder]: isOrderDrag && index === draggingIndex
                                })}
                                index={place}
                                key={sprite.id}
                                onAddSortable={onAddSortable}
                                onRemoveSortable={onRemoveSortable}
                            >
                                <ThrottledSpriteSelectorItem
                                    asset={sprite.costume && sprite.costume.asset}
                                    className={styles.tile}
                                    dragPayload={sprite.id}
                                    dragType={DragConstants.SPRITE_ORDER}
                                    id={sprite.id}
                                    index={index}
                                    name={sprite.name}
                                    number={place + 1}
                                    selected={sprite.id === selectedId}
                                    onClick={onSelectSprite}
                                />
                            </SortableAsset>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

SpriteOrder.propTypes = {
    containerRef: PropTypes.func,
    draggingIndex: PropTypes.number,
    draggingType: PropTypes.oneOf(Object.keys(DragConstants)),
    items: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string
    })),
    onAddSortable: PropTypes.func,
    onRemoveSortable: PropTypes.func,
    onSelectSprite: PropTypes.func,
    ordering: PropTypes.arrayOf(PropTypes.number),
    selectedId: PropTypes.string
};

export default SortableHOC(SpriteOrder);
