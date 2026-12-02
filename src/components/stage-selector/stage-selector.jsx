import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, intlShape, injectIntl, FormattedMessage} from 'react-intl';

import Box from 'scratch-paint/src/components/box/box.jsx';
import ActionMenu from '../action-menu/action-menu.jsx';
import Input from '../forms/input.jsx';
import BufferedInputHOC from 'scratch-paint/src/components/forms/buffered-input-hoc.jsx';
import styles from './stage-selector.css';
import {isRtl} from '@turbowarp/scratch-l10n';

import backdropIcon from '../action-menu/icon--backdrop.svg';
import fileUploadIcon from '../action-menu/icon--file-upload.svg';
import paintIcon from '../action-menu/icon--paint.svg';
import surpriseIcon from '../action-menu/icon--surprise.svg';
import searchIcon from '../action-menu/icon--search.svg';

const messages = defineMessages({
    addBackdropFromLibrary: {
        id: 'gui.spriteSelector.addBackdropFromLibrary',
        description: 'Button to add a stage in the target pane from library',
        defaultMessage: 'Choose a Backdrop'
    },
    addBackdropFromPaint: {
        id: 'gui.stageSelector.addBackdropFromPaint',
        description: 'Button to add a stage in the target pane from paint',
        defaultMessage: 'Paint'
    },
    addBackdropFromSurprise: {
        id: 'gui.stageSelector.addBackdropFromSurprise',
        description: 'Button to add a random stage in the target pane',
        defaultMessage: 'Surprise'
    },
    addBackdropFromFile: {
        id: 'gui.stageSelector.addBackdropFromFile',
        description: 'Button to add a stage in the target pane from file',
        defaultMessage: 'Upload Backdrop'
    }
});

const BufferedInput = BufferedInputHOC(Input);

// section 345: how the current backdrop is fitted to the stage; '' = its own size. A click goes to the next one.
const FIT_MODES = ['stretch', 'cover', ''];
const nextFitMode = mode => FIT_MODES[(FIT_MODES.indexOf(mode) + 1) % FIT_MODES.length];

const fitMessages = defineMessages({
    stretch: {
        id: 'gui.stageSelector.fitStretch',
        description: 'Backdrop scaling mode: stretched to the stage size',
        defaultMessage: 'Stretch'
    },
    cover: {
        id: 'gui.stageSelector.fitCover',
        description: 'Backdrop scaling mode: backdrop fills the stage, edges may be cut',
        defaultMessage: 'Cover'
    },
    original: {
        id: 'gui.stageSelector.fitOriginal',
        description: 'Backdrop scaling mode: backdrop keeps its own size',
        defaultMessage: 'Original size'
    },
    button: {
        id: 'gui.stageSelector.fitButton',
        description: 'Tooltip of the backdrop scaling button: current mode, then the mode a click gives',
        defaultMessage: 'Backdrop scaling: {mode} (click: {next})'
    },
    whole: {
        id: 'gui.stageSelector.fitWhole',
        description: 'Tooltip of the checkbox next to the backdrop scaling button (Stretch and Cover only)',
        defaultMessage: 'Scale by whole numbers: the closest that still fills the stage (Stretch and Cover)'
    },
    previous: {
        id: 'gui.stageSelector.previousBackdrop',
        description: 'Button that shows the previous backdrop',
        defaultMessage: 'Previous backdrop'
    },
    next: {
        id: 'gui.stageSelector.nextBackdrop',
        description: 'Button that shows the next backdrop',
        defaultMessage: 'Next backdrop'
    }
});

// the picture (filled) against the stage (outline), one per mode
const FIT_PICTURES = {
    'stretch': <rect height="10" width="12" x="2" y="1" />,
    'cover': <rect height="8" width="16" x="0" y="2" />,
    '': <rect height="4" width="4" x="6" y="4" />
};

const FitIcon = ({mode}) => (
    <svg
        className={styles.icon}
        viewBox="0 0 16 12"
    >
        <rect
            fill="none"
            height="10"
            stroke="currentColor"
            width="12"
            x="2.5"
            y="1.5"
        />
        <g fill="currentColor">{FIT_PICTURES[mode]}</g>
    </svg>
);
FitIcon.propTypes = {mode: PropTypes.string};

const Arrow = ({left}) => (
    <svg
        className={styles.arrowIcon}
        viewBox="0 0 6 8"
    >
        <path
            d={left ? 'M6 0V8L0 4Z' : 'M0 0V8L6 4Z'}
            fill="currentColor"
        />
    </svg>
);
Arrow.propTypes = {left: PropTypes.bool};

// ↑ grows, ↓ shrinks, – unchanged (only when the other side changes); by whole numbers (section 356): the factor, 2X or 1/2X
// (3×2X when the sides differ)
const direction = (from, to) => {
    if (to > from) return '↑';
    if (to < from) return '↓';
    return '–';
};

// section 357: a whole-number scale as 3 or, when shrunk, 1/2
const wholeFactor = f => (f >= 1 ? `${Math.round(f)}` : `1/${Math.round(1 / f)}`);

const sizeText = (sizes, whole) => {
    if (!sizes) return '';
    const [w, h, dw, dh] = sizes.map(Math.round);
    if (w === dw && h === dh) return `${w}×${h}`;
    let change;
    if (whole) {
        const x = wholeFactor(sizes[2] / sizes[0]);
        const y = wholeFactor(sizes[3] / sizes[1]);
        change = x === y ? `${x}X` : `${x}×${y}X`;
    } else {
        const x = direction(w, dw);
        const y = direction(h, dh);
        change = x === y ? x : x + y;
    }
    return `${w}×${h} ${change} ${dw}×${dh}`;
};

const stopEvent = e => e.stopPropagation();

const StageSelector = props => {
    const {
        backdropCount,
        backdropFit,
        backdropFitWhole,
        backdropIndex,
        backdropName,
        fitSizes,
        containerRef,
        dragOver,
        fileInputRef,
        intl,
        selected,
        raised,
        receivedBlocks,
        url,
        onBackdropFileUploadClick,
        onBackdropFileUpload,
        onClick,
        onCycleFit,
        onToggleFitWhole,
        onNextBackdrop,
        onPrevBackdrop,
        onRenameBackdrop,
        onMouseEnter,
        onMouseLeave,
        onNewBackdropClick,
        onSurpriseBackdropClick,
        onEmptyBackdropClick,
        ...componentProps
    } = props;
    return (
        <Box
            className={classNames(styles.stageSelector, {
                [styles.isSelected]: selected,
                [styles.raised]: raised || dragOver,
                [styles.receivedBlocks]: receivedBlocks
            })}
            componentRef={containerRef}
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            {...componentProps}
        >
            {url ? (
                <img
                    className={styles.costumeCanvas}
                    src={url}
                />
            ) : null}
            <div className={styles.header}>
                <div className={styles.line}>
                    <button
                        className={styles.iconButton}
                        title={intl.formatMessage(fitMessages.button, {
                            mode: intl.formatMessage(fitMessages[backdropFit || 'original']),
                            next: intl.formatMessage(fitMessages[nextFitMode(backdropFit) || 'original'])
                        })}
                        type="button"
                        onClick={onCycleFit}
                    >
                        <FitIcon mode={backdropFit} />
                    </button>
                    <button
                        aria-checked={backdropFitWhole}
                        className={styles.iconButton}
                        disabled={!backdropFit}
                        role="checkbox"
                        title={intl.formatMessage(fitMessages.whole)}
                        type="button"
                        onClick={onToggleFitWhole}
                    >
                        <span
                            className={classNames(styles.checkbox, {
                                [styles.checked]: backdropFitWhole
                            })}
                        />
                    </button>
                    <span className={styles.text}>{sizeText(fitSizes, backdropFitWhole && !!backdropFit)}</span>
                </div>
                <div className={styles.line}>
                    <button
                        className={styles.iconButton}
                        title={intl.formatMessage(fitMessages.previous)}
                        type="button"
                        onClick={onPrevBackdrop}
                    >
                        <Arrow left />
                    </button>
                    <span className={styles.count}>{`${backdropIndex + 1}/${backdropCount}`}</span>
                    <button
                        className={styles.iconButton}
                        title={intl.formatMessage(fitMessages.next)}
                        type="button"
                        onClick={onNextBackdrop}
                    >
                        <Arrow />
                    </button>
                    <BufferedInput
                        className={styles.nameInput}
                        tabIndex="0"
                        title={backdropName}
                        type="text"
                        value={backdropName}
                        onClick={stopEvent}
                        onSubmit={onRenameBackdrop}
                    />
                </div>
            </div>
            <ActionMenu
                flush
                className={styles.addButton}
                img={backdropIcon}
                moreButtons={[
                    {
                        title: intl.formatMessage(messages.addBackdropFromFile),
                        img: fileUploadIcon,
                        onClick: onBackdropFileUploadClick,
                        fileAccept: '.svg, .png, .bmp, .jpg, .jpeg, .jfif, .webp, .gif',
                        fileChange: onBackdropFileUpload,
                        fileInput: fileInputRef,
                        fileMultiple: true
                    }, {
                        title: intl.formatMessage(messages.addBackdropFromSurprise),
                        img: surpriseIcon,
                        onClick: onSurpriseBackdropClick

                    }, {
                        title: intl.formatMessage(messages.addBackdropFromPaint),
                        img: paintIcon,
                        onClick: onEmptyBackdropClick
                    }, {
                        title: intl.formatMessage(messages.addBackdropFromLibrary),
                        img: searchIcon,
                        onClick: onNewBackdropClick
                    }
                ]}
                title={intl.formatMessage(messages.addBackdropFromLibrary)}
                tooltipPlace={isRtl(intl.locale) ? 'right' : 'left'}
                onClick={onNewBackdropClick}
            />
        </Box>
    );
};

StageSelector.propTypes = {
    backdropCount: PropTypes.number.isRequired,
    backdropFit: PropTypes.string,
    backdropFitWhole: PropTypes.bool,
    backdropIndex: PropTypes.number,
    backdropName: PropTypes.string,
    fitSizes: PropTypes.arrayOf(PropTypes.number),
    containerRef: PropTypes.func,
    dragOver: PropTypes.bool,
    fileInputRef: PropTypes.func,
    intl: intlShape.isRequired,
    onBackdropFileUpload: PropTypes.func,
    onBackdropFileUploadClick: PropTypes.func,
    onClick: PropTypes.func,
    onCycleFit: PropTypes.func,
    onToggleFitWhole: PropTypes.func,
    onNextBackdrop: PropTypes.func,
    onPrevBackdrop: PropTypes.func,
    onRenameBackdrop: PropTypes.func,
    onEmptyBackdropClick: PropTypes.func,
    onMouseEnter: PropTypes.func,
    onMouseLeave: PropTypes.func,
    onNewBackdropClick: PropTypes.func,
    onSurpriseBackdropClick: PropTypes.func,
    raised: PropTypes.bool.isRequired,
    receivedBlocks: PropTypes.bool.isRequired,
    selected: PropTypes.bool.isRequired,
    url: PropTypes.string
};

export {nextFitMode};
export default injectIntl(StageSelector);
