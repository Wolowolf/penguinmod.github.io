// Desktop fork (section 463): the costume editor's sprite sheet dialog. The sheet is cut by a grid or by an atlas
// file into costumes, which become one animation (grid) or the atlas's animations (lib/pm-sprite-sheet.js).
import PropTypes from 'prop-types';
import React from 'react';
import bindAll from 'lodash.bindall';
import {defineMessages, injectIntl, intlShape} from 'react-intl';

import Modal from '../../containers/modal.jsx';
import {
    atlasAnimations, cutFrame, gridFrames, guessGrid, importFrames, isEmpty, parseAtlas
} from '../../lib/pm-sprite-sheet.js';

import styles from './sprite-sheet-modal.css';

const messages = defineMessages({
    title: {defaultMessage: 'Import Sprite Sheet', description: 'Title of the sprite sheet dialog', id: 'pm.spriteSheet.title'},
    columns: {defaultMessage: 'Columns', description: 'Sprite sheet dialog: cells across', id: 'pm.spriteSheet.columns'},
    rows: {defaultMessage: 'Rows', description: 'Sprite sheet dialog: cells down', id: 'pm.spriteSheet.rows'},
    skipEmpty: {defaultMessage: 'Skip empty frames', description: 'Sprite sheet dialog: leave out fully transparent cells', id: 'pm.spriteSheet.skipEmpty'},
    atlas: {defaultMessage: 'Atlas file (XML or JSON)…', description: 'Sprite sheet dialog: button to cut by an atlas file instead of a grid', id: 'pm.spriteSheet.atlas'},
    useGrid: {defaultMessage: 'Use grid', description: 'Sprite sheet dialog: button to cut by the grid again', id: 'pm.spriteSheet.useGrid'},
    badAtlas: {defaultMessage: 'This atlas file could not be read.', description: 'Sprite sheet dialog: the atlas file has no frames', id: 'pm.spriteSheet.badAtlas'},
    name: {defaultMessage: 'Animation', description: 'Sprite sheet dialog: the animation name', id: 'pm.spriteSheet.name'},
    fps: {defaultMessage: 'FPS', description: 'Sprite sheet dialog: frames per second', id: 'pm.spriteSheet.fps'},
    mode: {defaultMessage: 'Mode', description: 'Sprite sheet dialog: loop, once or ping-pong', id: 'pm.spriteSheet.mode'},
    loop: {defaultMessage: 'loop', description: 'Animation mode', id: 'pm.spriteSheet.loop'},
    once: {defaultMessage: 'once', description: 'Animation mode', id: 'pm.spriteSheet.once'},
    pingPong: {defaultMessage: 'ping-pong', description: 'Animation mode', id: 'pm.spriteSheet.pingPong'},
    summary: {
        defaultMessage: '{frames, plural, one {# frame} other {# frames}}, {animations, plural, one {# animation} other {# animations}}',
        description: 'Sprite sheet dialog: what will be imported',
        id: 'pm.spriteSheet.summary'
    },
    cancel: {defaultMessage: 'Cancel', description: 'Sprite sheet dialog: close without importing', id: 'pm.spriteSheet.cancel'},
    import: {defaultMessage: 'Import', description: 'Sprite sheet dialog: add the costumes and animations', id: 'pm.spriteSheet.import'}
});

const PREVIEW_WIDTH = 420;
const PREVIEW_HEIGHT = 240;
const MAX_CELLS = 4096;

const whole = value => Math.max(1, Math.min(MAX_CELLS, Math.floor(Number(value)) || 1));

class SpriteSheetModal extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, ['handleColumns', 'handleRows', 'handleSkipEmpty', 'handleAtlasClick', 'handleAtlasFile',
            'handleUseGrid', 'handleName', 'handleFps', 'handleMode', 'handleImport', 'setCanvas', 'setAtlasInput']);
        this.state = {
            image: null, columns: 1, rows: 1, skipEmpty: true, atlas: null, atlasName: '', atlasError: false,
            name: props.name, fps: '12', mode: 'loop', busy: false
        };
    }
    componentDidMount () {
        const image = new Image();
        image.onload = () => this.setState(Object.assign({image}, guessGrid(image.width, image.height)));
        image.src = this.props.dataUrl;
        this.resizeListener = () => this.draw();
        window.addEventListener('resize', this.resizeListener);
    }
    componentDidUpdate () {
        this.draw();
    }
    componentWillUnmount () {
        window.removeEventListener('resize', this.resizeListener);
    }
    frames () {
        const {image, atlas, columns, rows} = this.state;
        if (!image) return [];
        if (atlas) return atlas.frames;
        if (columns * rows > MAX_CELLS) return [];
        return gridFrames(image.width, image.height, columns, rows);
    }
    // the preview: the sheet scaled to fit (whole pixels when it is smaller), each frame outlined in the accent
    draw () {
        const canvas = this.canvas;
        const image = this.state.image;
        if (!canvas || !image) return;
        const ratio = window.devicePixelRatio || 1;
        const scale = Math.min(PREVIEW_WIDTH / image.width, PREVIEW_HEIGHT / image.height);
        const fit = scale >= 1 ? Math.floor(scale) : scale;
        const width = Math.max(1, Math.round(image.width * fit * ratio));
        const height = Math.max(1, Math.round(image.height * fit * ratio));
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = `${width / ratio}px`;
        canvas.style.height = `${height / ratio}px`;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(image, 0, 0, width, height);
        ctx.fillStyle = getComputedStyle(canvas).getPropertyValue('--ui-accent')
            .trim() || '#0096d6';
        const line = Math.max(1, Math.round(ratio));
        const to = value => Math.round(value * fit * ratio);
        for (const item of this.frames()) {
            const sheetW = item.rotated ? item.h : item.w;
            const sheetH = item.rotated ? item.w : item.h;
            const x = to(item.x);
            const y = to(item.y);
            const w = Math.max(line, to(item.x + sheetW) - x);
            const h = Math.max(line, to(item.y + sheetH) - y);
            ctx.fillRect(x, y, w, line);
            ctx.fillRect(x, y + h - line, w, line);
            ctx.fillRect(x, y, line, h);
            ctx.fillRect(x + w - line, y, line, h);
        }
    }
    animations (count) {
        const fps = Math.max(0, Number(this.state.fps) || 0);
        if (this.state.atlas) return atlasAnimations(this.state.atlas, fps, this.state.mode);
        const frames = [];
        for (let i = 0; i < count; i++) frames.push([i, 1]);
        return [{name: this.state.name.trim() || this.props.name, fps, mode: this.state.mode, frames}];
    }
    handleColumns (e) {
        this.setState({columns: whole(e.target.value)});
    }
    handleRows (e) {
        this.setState({rows: whole(e.target.value)});
    }
    handleSkipEmpty (e) {
        this.setState({skipEmpty: e.target.checked});
    }
    handleAtlasClick () {
        this.atlasInput.click();
    }
    handleAtlasFile (e) {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        file.text().then(text => {
            this.setState({atlas: parseAtlas(text), atlasName: file.name, atlasError: false});
        })
            .catch(() => this.setState({atlas: null, atlasName: '', atlasError: true}));
    }
    handleUseGrid () {
        this.setState({atlas: null, atlasName: '', atlasError: false});
    }
    handleName (e) {
        this.setState({name: e.target.value});
    }
    handleFps (e) {
        this.setState({fps: e.target.value});
    }
    handleMode (e) {
        this.setState({mode: e.target.value});
    }
    async handleImport () {
        if (this.state.busy || !this.state.image) return;
        this.setState({busy: true});
        const image = this.state.image;
        const base = this.state.name.trim() || this.props.name;
        let pictures = this.frames().map(item => ({name: item.name, canvas: cutFrame(image, item)}));
        let animations;
        if (this.state.atlas) {
            animations = this.animations(pictures.length);
        } else {
            if (this.state.skipEmpty) pictures = pictures.filter(picture => !isEmpty(picture.canvas));
            pictures.forEach((picture, i) => {
                picture.name = `${base}${i + 1}`;
            });
            animations = pictures.length > 1 ? this.animations(pictures.length) : [];
        }
        try {
            await importFrames(this.props.vm, this.props.targetId, pictures, animations);
        } finally {
            this.props.onClose();
        }
    }
    setCanvas (canvas) {
        this.canvas = canvas;
    }
    setAtlasInput (input) {
        this.atlasInput = input;
    }
    render () {
        const {intl} = this.props;
        const {atlas} = this.state;
        const frames = this.frames();
        const animationCount = atlas ? atlasAnimations(atlas, 1, 'loop').length : (frames.length > 1 ? 1 : 0);
        const number = (label, value, onChange, min) => (
            <label className={styles.field}>
                <span>{label}</span>
                <input
                    className={styles.input}
                    min={min}
                    type="number"
                    value={value}
                    onChange={onChange}
                />
            </label>
        );
        return (
            <Modal
                className={styles.modalContent}
                contentLabel={intl.formatMessage(messages.title)}
                id="pmSpriteSheet"
                onRequestClose={this.props.onClose}
            >
                <div className={styles.body}>
                    <div className={styles.preview}>
                        <canvas ref={this.setCanvas} />
                    </div>
                    {atlas ? (
                        <div className={styles.row}>
                            <span className={styles.atlasName}>{this.state.atlasName}</span>
                            <button
                                className={styles.button}
                                onClick={this.handleUseGrid}
                            >{intl.formatMessage(messages.useGrid)}</button>
                        </div>
                    ) : (
                        <div className={styles.row}>
                            {number(intl.formatMessage(messages.columns), this.state.columns, this.handleColumns, 1)}
                            {number(intl.formatMessage(messages.rows), this.state.rows, this.handleRows, 1)}
                            <label className={styles.check}>
                                <input
                                    checked={this.state.skipEmpty}
                                    type="checkbox"
                                    onChange={this.handleSkipEmpty}
                                />
                                <span>{intl.formatMessage(messages.skipEmpty)}</span>
                            </label>
                        </div>
                    )}
                    <div className={styles.row}>
                        <button
                            className={styles.button}
                            onClick={this.handleAtlasClick}
                        >{intl.formatMessage(messages.atlas)}</button>
                        <input
                            accept=".xml,.json,.txt"
                            className={styles.hidden}
                            ref={this.setAtlasInput}
                            type="file"
                            onChange={this.handleAtlasFile}
                        />
                        {this.state.atlasError ? (
                            <span className={styles.error}>{intl.formatMessage(messages.badAtlas)}</span>
                        ) : null}
                    </div>
                    <div className={styles.row}>
                        {atlas ? null : (
                            <label className={styles.field}>
                                <span>{intl.formatMessage(messages.name)}</span>
                                <input
                                    className={styles.input}
                                    type="text"
                                    value={this.state.name}
                                    onChange={this.handleName}
                                />
                            </label>
                        )}
                        {number(intl.formatMessage(messages.fps), this.state.fps, this.handleFps, 0)}
                        <label className={styles.field}>
                            <span>{intl.formatMessage(messages.mode)}</span>
                            <select
                                className={styles.input}
                                value={this.state.mode}
                                onChange={this.handleMode}
                            >
                                <option value="loop">{intl.formatMessage(messages.loop)}</option>
                                <option value="once">{intl.formatMessage(messages.once)}</option>
                                <option value="ping-pong">{intl.formatMessage(messages.pingPong)}</option>
                            </select>
                        </label>
                    </div>
                    <div className={styles.footer}>
                        <span className={styles.summary}>
                            {intl.formatMessage(messages.summary, {frames: frames.length, animations: animationCount})}
                        </span>
                        <button
                            className={styles.button}
                            onClick={this.props.onClose}
                        >{intl.formatMessage(messages.cancel)}</button>
                        <button
                            className={styles.mainButton}
                            disabled={this.state.busy || !frames.length}
                            onClick={this.handleImport}
                        >{intl.formatMessage(messages.import)}</button>
                    </div>
                </div>
            </Modal>
        );
    }
}

SpriteSheetModal.propTypes = {
    dataUrl: PropTypes.string.isRequired,
    intl: intlShape.isRequired,
    name: PropTypes.string.isRequired,
    onClose: PropTypes.func.isRequired,
    targetId: PropTypes.string.isRequired,
    vm: PropTypes.shape({}).isRequired
};

export default injectIntl(SpriteSheetModal);
