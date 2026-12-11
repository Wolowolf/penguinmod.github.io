import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';

import DeleteButton from '../delete-button/delete-button.jsx';
import styles from './sprite-selector-item.css';
import {ContextMenuTrigger} from 'react-contextmenu';
import {DangerousMenuItem, ContextMenu, MenuItem} from '../context-menu/context-menu.jsx';
import {FormattedMessage} from 'react-intl';
import Input from '../forms/input.jsx';
import BufferedInputHOC from 'scratch-paint/src/components/forms/buffered-input-hoc.jsx';
import {registerGroup, unregisterGroup} from '../../lib/pm-script-activity.js';

const BufferedInput = BufferedInputHOC(Input);

// the name box and the eye are clicked or typed in, not dragged like the tile
const stopEvent = e => e.stopPropagation();

// react-contextmenu requires unique id to match trigger and context menu
let contextMenuId = 0;

// section 357: a small stemless arrow button in the tile's L (layer sidebar, name bar)
const ArrowButton = ({className, direction, disabled, onClick, title}) => (
    <button
        className={classNames(styles.tileButton, styles.arrowButton, className)}
        disabled={disabled}
        title={title}
        type="button"
        onClick={onClick}
        onMouseDown={stopEvent}
        onTouchStart={stopEvent}
    >
        <span className={classNames(styles.tileIcon, styles.chevron, styles[direction])} />
    </button>
);

ArrowButton.propTypes = {
    className: PropTypes.string,
    direction: PropTypes.oneOf(['up', 'down', 'left', 'right']).isRequired,
    disabled: PropTypes.bool,
    onClick: PropTypes.func.isRequired,
    title: PropTypes.string
};

// section 375: an element that shows what several sprites do (lib/pm-script-activity.js sets its data attributes)
class ActivityGroup extends React.Component {
    constructor (props) {
        super(props);
        this.setRef = this.setRef.bind(this);
    }
    componentDidUpdate (prevProps) {
        if (prevProps.ids !== this.props.ids && this.elem) registerGroup(this.elem, this.props.ids);
    }
    componentWillUnmount () {
        if (this.elem) unregisterGroup(this.elem);
    }
    setRef (elem) {
        if (this.elem) unregisterGroup(this.elem);
        this.elem = elem;
        if (elem) registerGroup(elem, this.props.ids);
    }
    render () {
        const {ids, ...props} = this.props; // eslint-disable-line no-unused-vars
        return <div ref={this.setRef} {...props} />;
    }
}

ActivityGroup.propTypes = {
    ids: PropTypes.arrayOf(PropTypes.string).isRequired
};

// section 375: running, waiting, error, top to bottom, as a hairline along the cell's left edge
const CellBars = () => (
    <div className={styles.cellBars}>
        <span className={styles.barRun} />
        <span className={styles.barWait} />
        <span className={styles.barError} />
    </div>
);

// section 375: a closed folder's picture: its first items in a grid (size from the folders addon), "..." for the rest
const FolderGrid = ({grid}) => (
    <div className={styles.spriteImageOuter}>
        <div
            className={styles.folderGrid}
            style={{
                gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`
            }}
        >
            {grid.cells.map(cell => {
                const content = cell.src ? (
                    <img
                        className={styles.folderCellImage}
                        draggable={false}
                        src={cell.src}
                    />
                ) : <span className={styles.folderMore}>{'...'}</span>;
                return cell.ids ? (
                    <ActivityGroup
                        className={styles.folderCell}
                        ids={cell.ids}
                        key={cell.key}
                    >
                        <CellBars />
                        {content}
                    </ActivityGroup>
                ) : (
                    <div
                        className={styles.folderCell}
                        key={cell.key}
                    >{content}</div>
                );
            })}
        </div>
    </div>
);

FolderGrid.propTypes = {
    grid: PropTypes.shape({
        cols: PropTypes.number,
        rows: PropTypes.number,
        cells: PropTypes.arrayOf(PropTypes.shape({
            key: PropTypes.string,
            src: PropTypes.string,
            ids: PropTypes.arrayOf(PropTypes.string)
        }))
    }).isRequired
};

const EyeButton = ({onClick, visible}) => (
    <button
        className={classNames(styles.tileButton, styles.eyeToggle)}
        title={visible ? 'Hide' : 'Show'}
        type="button"
        onClick={onClick}
        onMouseDown={stopEvent}
        onTouchStart={stopEvent}
    >
        <span className={classNames(styles.tileIcon, visible ? styles.eyeShow : styles.eyeHide)} />
    </button>
);

EyeButton.propTypes = {
    onClick: PropTypes.func.isRequired,
    visible: PropTypes.bool
};

/* section 361: mute / unmute; lights while the sprite plays a sound (lib/pm-script-activity.js) */
const SpeakerButton = ({onClick, title}) => (
    <button
        className={classNames(styles.tileButton, styles.speakerToggle)}
        title={title}
        type="button"
        onClick={onClick}
        onMouseDown={stopEvent}
        onTouchStart={stopEvent}
    >
        <span className={classNames(styles.tileIcon, styles.speaker)} />
    </button>
);

SpeakerButton.propTypes = {
    onClick: PropTypes.func.isRequired,
    title: PropTypes.string
};

// the name box of a sprite or a folder
const NameInput = ({name, onSubmit}) => (
    <BufferedInput
        className={styles.spriteNameInput}
        tabIndex="0"
        type="text"
        value={name}
        onMouseDown={stopEvent}
        onSubmit={onSubmit}
        onTouchStart={stopEvent}
    />
);

NameInput.propTypes = {
    name: PropTypes.any, // eslint-disable-line react/forbid-prop-types
    onSubmit: PropTypes.func.isRequired
};

const SpriteSelectorItem = props => (
    <ContextMenuTrigger
        attributes={{
            className: classNames(props.className, styles.spriteSelectorItem, {
                [styles.isSelected]: props.selected,
                [styles.hasControls]: !!props.onNameSubmit
            }),
            onClick: props.onClick,
            onMouseEnter: props.onMouseEnter,
            onMouseLeave: props.onMouseLeave,
            onMouseDown: props.onMouseDown,
            onTouchStart: props.onMouseDown
        }}
        disable={props.preventContextMenu}
        id={`${props.name}-${contextMenuId}`}
        ref={props.componentRef}
    >
        {typeof props.number === 'undefined' ? null : (
            <div className={styles.number}>{props.number}</div>
        )}
        {props.folderGrid ? <FolderGrid grid={props.folderGrid} /> : null}
        {props.costumeURL && !props.folderGrid ? (
            <div className={styles.spriteImageOuter}>
                <div className={styles.spriteImageInner}>
                    <img
                        className={styles.spriteImage}
                        draggable={false}
                        src={props.costumeURL}
                    />
                </div>
                {props.onToggleMute && !props.folderSpriteIds ? (
                    /* section 362: how many clones the sprite has now (lib/pm-script-activity.js fills it in) */
                    <div
                        className={styles.cloneCount}
                        data-pm-clone-count="ok"
                    />
                ) : null}
                {props.onCostumeNext && props.costumeCount > 1 ? (
                    <div className={styles.costumeCount}>{props.costumeIndex + 1}/{props.costumeCount}</div>
                ) : null}
            </div>
        ) : null}
        {props.onToggleVisible && !props.folderSpriteIds ? (
            /* desktop (sections 352, 357): the tile's sidebar, top to bottom: layer controls, eye, speaker, activity bars */
            <div className={styles.tileSidebar}>
                {props.onLayerUp && props.layer ? (
                    <React.Fragment>
                        {/* section 430: each arrow button also covers its half of the number (drawn over them) */}
                        <ArrowButton
                            className={styles.layerUp}
                            direction="up"
                            disabled={props.layer >= props.layerCount}
                            title="Forward a layer (layer 1 = back)"
                            onClick={props.onLayerUp}
                        />
                        <div className={styles.layerNumber}>{props.layer}</div>
                        <ArrowButton
                            className={styles.layerDown}
                            direction="down"
                            disabled={props.layer <= 1}
                            title="Back a layer (layer 1 = back)"
                            onClick={props.onLayerDown}
                        />
                    </React.Fragment>
                ) : null}
                <EyeButton
                    visible={props.visible}
                    onClick={props.onToggleVisible}
                />
                {props.onToggleMute ? (
                    <SpeakerButton
                        title="Mute / unmute this sprite"
                        onClick={props.onToggleMute}
                    />
                ) : null}
                {/* section 360: running, waiting, error: one bar each, lit by lib/pm-script-activity.js's data attributes */}
                <div className={styles.statusBars}>
                    <span className={styles.barRun} />
                    <span className={styles.barWait} />
                    <span className={styles.barError} />
                </div>
            </div>
        ) : null}
        {props.onNameSubmit && props.folderSpriteIds ? (
            /* section 375: a sprite folder has no sidebar: its bar holds the eye, the speaker (all its sprites), the name */
            <ActivityGroup
                className={classNames(styles.spriteInfo, styles.spriteControls)}
                ids={props.folderSpriteIds}
            >
                <EyeButton
                    visible={props.visible}
                    onClick={props.onToggleVisible}
                />
                <SpeakerButton
                    title="Mute / unmute the sprites in this folder"
                    onClick={props.onToggleMute}
                />
                <NameInput
                    name={props.name}
                    onSubmit={props.onNameSubmit}
                />
            </ActivityGroup>
        ) : props.onNameSubmit ? (
            /* desktop: a sprite tile's bar is its name box, the whole tile wide */
            <div className={classNames(styles.spriteInfo, styles.spriteControls)}>
                {props.onCostumePrev ? (
                    <ArrowButton
                        className={classNames(styles.costumeArrow, {[styles.isSingle]: !(props.costumeCount > 1)})}
                        direction="left"
                        title="Previous costume"
                        onClick={props.onCostumePrev}
                    />
                ) : null}
                <div className={styles.nameWrap}>
                    <NameInput
                        name={props.name}
                        onSubmit={props.onNameSubmit}
                    />
                    {props.onCostumePrev ? (
                        /* shown in place of the name while a costume arrow is hovered */
                        <div className={styles.costumeName}>{props.costumeName}</div>
                    ) : null}
                </div>
                {props.onCostumeNext ? (
                    <ArrowButton
                        className={classNames(styles.costumeArrow, {[styles.isSingle]: !(props.costumeCount > 1)})}
                        direction="right"
                        title="Next costume"
                        onClick={props.onCostumeNext}
                    />
                ) : null}
            </div>
        ) : <div className={styles.spriteInfo}>
            <div className={styles.spriteName}>{props.name}</div>
            {props.details ? (
                <div className={styles.spriteDetails}>{props.details}</div>
            ) : null}
        </div>}
        {(props.selected && props.onDeleteButtonClick && !props.noDeleteButton) ? (
            <DeleteButton
                className={styles.deleteButton}
                onClick={props.onDeleteButtonClick}
            />
        ) : null }
        {props.onDuplicateButtonClick || props.onDeleteButtonClick || props.onExportButtonClick ? (
            <ContextMenu id={`${props.name}-${contextMenuId++}`}>
                {props.onDuplicateButtonClick ? (
                    <MenuItem onClick={props.onDuplicateButtonClick}>
                        <FormattedMessage
                            defaultMessage="Duplicate"
                            description="Menu item to duplicate in the right click menu"
                            id="gui.spriteSelectorItem.contextMenuDuplicate"
                        />
                    </MenuItem>
                ) : null}
                {props.onExportButtonClick ? (
                    <MenuItem onClick={props.onExportButtonClick}>
                        <FormattedMessage
                            defaultMessage="Export"
                            description="Menu item to export the selected item"
                            id="gui.spriteSelectorItem.contextMenuExport"
                        />
                    </MenuItem>
                ) : null }
                {props.onRenameButtonClick ? (
                    <MenuItem onClick={props.onRenameButtonClick}>
                        <FormattedMessage
                            defaultMessage="Rename"
                            description="Menu item to rename an item"
                            id="tw.spriteSelectorItem.rename"
                        />
                    </MenuItem>
                ) : null}
                {props.onDeleteButtonClick ? (
                    <DangerousMenuItem onClick={props.onDeleteButtonClick}>
                        <FormattedMessage
                            defaultMessage="Delete"
                            description="Menu item to delete in the right click menu"
                            id="gui.spriteSelectorItem.contextMenuDelete"
                        />
                    </DangerousMenuItem>
                ) : null }
            </ContextMenu>
        ) : null}
    </ContextMenuTrigger>
);

SpriteSelectorItem.propTypes = {
    className: PropTypes.string,
    componentRef: PropTypes.func,
    costumeCount: PropTypes.number,
    costumeIndex: PropTypes.number,
    costumeName: PropTypes.string,
    costumeURL: PropTypes.string,
    details: PropTypes.string,
    folderGrid: PropTypes.object, // eslint-disable-line react/forbid-prop-types
    folderSpriteIds: PropTypes.arrayOf(PropTypes.string),
    // eslint-disable-next-line react/forbid-prop-types
    name: PropTypes.any,
    layer: PropTypes.number,
    layerCount: PropTypes.number,
    number: PropTypes.number,
    onClick: PropTypes.func,
    onCostumeNext: PropTypes.func,
    onCostumePrev: PropTypes.func,
    onDeleteButtonClick: PropTypes.func,
    noDeleteButton: PropTypes.bool,
    onDuplicateButtonClick: PropTypes.func,
    onExportButtonClick: PropTypes.func,
    onLayerDown: PropTypes.func,
    onLayerUp: PropTypes.func,
    onRenameButtonClick: PropTypes.func,
    onMouseDown: PropTypes.func,
    onMouseEnter: PropTypes.func,
    onMouseLeave: PropTypes.func,
    onNameSubmit: PropTypes.func,
    onToggleMute: PropTypes.func,
    onToggleVisible: PropTypes.func,
    preventContextMenu: PropTypes.bool,
    selected: PropTypes.bool.isRequired,
    visible: PropTypes.bool
};

export default SpriteSelectorItem;
