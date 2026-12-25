import classNames from 'classnames';
import { connect } from 'react-redux';
import { compose } from 'redux';
import { defineMessages, FormattedMessage, injectIntl, intlShape } from 'react-intl';
import PropTypes from 'prop-types';
import bindAll from 'lodash.bindall';
import bowser from 'bowser';
import React from 'react';

import Box from 'scratch-paint/src/components/box/box.jsx';
import LanguageMenu from './language-menu.jsx';
import MenuBarMenu from './menu-bar-menu.jsx';
import { MenuItem, MenuSection } from '../menu/menu.jsx';
import SB3Downloader from '../../containers/sb3-downloader.jsx';
import DeletionRestorer from '../../containers/deletion-restorer.jsx';
import MenuBarHOC from '../../containers/menu-bar-hoc.jsx';

import { openSettingsModal, openRestorePointModal } from '../../reducers/modals';
import { requestNewProject } from '../../reducers/project-state';
import {
    openFileMenu,
    closeFileMenu,
    fileMenuOpen,
    openSettingsMenu,
    closeSettingsMenu,
    settingsMenuOpen,
    openErrorsMenu,
    closeErrorsMenu,
    errorsMenuOpen
} from '../../reducers/menus';
import { setFileHandle } from '../../reducers/tw.js';

import styles from './menu-bar.css';

import dropdownCaret from './dropdown-caret.svg';
import errorIcon from './tw-error.svg';
import themeIcon from './tw-moon.svg';

import sharedMessages from '../../lib/shared-messages';

import { downloadLogs } from '../../lib/pm-log-capture.js';
import menuIconMarkup from '../../lib/pm-menu-icons.js';

const messages = defineMessages({
    file: {
        id: 'gui.menuBar.file',
        defaultMessage: 'File',
        description: 'Text for file dropdown menu'
    },
    settings: {
        id: 'gui.menuBar.settings',
        defaultMessage: 'Settings',
        description: 'Name of the settings menu'
    },
    addons: {
        // Note: this string is used by scratch-vm for the addons blocks category
        id: 'tw.menuBar.addons',
        defaultMessage: 'Addons',
        description: 'Menu bar item for addon settings'
    },
    theme: {
        id: 'pm.menuBar.theme',
        defaultMessage: 'Theme',
        description: 'Name shown when hovering the menu bar button that switches between light and dark theme'
    }
});

const twMessages = defineMessages({
    compileError: {
        id: 'tw.menuBar.compileError',
        defaultMessage: '{sprite}: {error}',
        description: 'Error message in error menu'
    }
});

class MenuBar extends React.Component {
    constructor(props) {
        super(props);
        bindAll(this, [
            'handleClickNew',
            'handleClickNewWindow',
            'handleClickPackager',
            'handleClickRestorePoints',
            'handleClickAppSettings',
            'handleClickCredits',
            'handleClickDownloadLogs',
            'handleKeyPress',
            'handleRestoreOption',
            'getSaveToComputerHandler',
            'restoreOptionMessage'
        ]);
    }
    componentDidMount() {
        document.addEventListener('keydown', this.handleKeyPress);
        document.documentElement.lang = this.props.locale;
    }
    componentDidUpdate(prevProps) {
        if (prevProps.locale !== this.props.locale) document.documentElement.lang = this.props.locale;
    }
    componentWillUnmount() {
        document.removeEventListener('keydown', this.handleKeyPress);
    }
    handleClickNew() {
        const readyToReplaceProject = this.props.confirmReadyToReplaceProject(
            this.props.intl.formatMessage(sharedMessages.replaceProjectWarning)
        );
        this.props.onRequestCloseFile();
        if (readyToReplaceProject) {
            this.props.onClickNew();
        }
        this.props.onRequestCloseFile();
    }
    handleClickNewWindow() {
        this.props.onClickNewWindow();
        this.props.onRequestCloseFile();
    }
    handleClickPackager() {
        this.props.onClickPackager();
        this.props.onRequestCloseFile();
    }
    handleClickRestorePoints() {
        this.props.onClickRestorePoints();
        this.props.onRequestCloseFile();
    }
    handleClickAppSettings() {
        this.props.onClickAppSettings();
        this.props.onRequestCloseSettings();
    }
    handleClickCredits() {
        this.props.onClickCredits();
        this.props.onRequestCloseSettings();
    }
    handleRestoreOption(restoreFun) {
        return () => {
            restoreFun();
            this.props.onRequestCloseFile();
        };
    }
    handleKeyPress(event) {
        const modifier = bowser.mac ? event.metaKey : event.ctrlKey;
        if (modifier && event.key.toLowerCase() === 's') {
            this.props.handleSaveProject();
            event.preventDefault();
        }
    }
    getSaveToComputerHandler(downloadProjectCallback) {
        return () => {
            this.props.onRequestCloseFile();
            downloadProjectCallback();
        };
    }

    restoreOptionMessage(deletedItem) {
        switch (deletedItem) {
            case 'Sprite':
                return (<FormattedMessage
                    defaultMessage="Restore Sprite"
                    description="Menu bar item for restoring the last deleted sprite."
                    id="gui.menuBar.restoreSprite"
                />);
            case 'Sound':
                return (<FormattedMessage
                    defaultMessage="Restore Sound"
                    description="Menu bar item for restoring the last deleted sound."
                    id="gui.menuBar.restoreSound"
                />);
            case 'Costume':
                return (<FormattedMessage
                    defaultMessage="Restore Costume"
                    description="Menu bar item for restoring the last deleted costume."
                    id="gui.menuBar.restoreCostume"
                />);
            default: {
                return (<FormattedMessage
                    defaultMessage="Restore"
                    description="Menu bar item for restoring the last deleted item in its disabled state." /* eslint-disable-line max-len */
                    id="gui.menuBar.restore"
                />);
            }
        }
    }
    handleClickDownloadLogs() {
        downloadLogs();
        this.props.onRequestCloseFile();
    }
    render() {
        const newProjectMessage = (
            <FormattedMessage
                defaultMessage="New"
                description="Menu bar item for creating a new project"
                id="gui.menuBar.new"
            />
        );
        const {intl} = this.props;
        // Section 396: the bar shows icons; each one's name appears when hovered (title, like the window buttons).
        const fileName = intl.formatMessage(messages.file);
        const settingsName = intl.formatMessage(messages.settings);
        const addonsName = intl.formatMessage(messages.addons);
        const themeName = intl.formatMessage(messages.theme);
        return (
            <Box
                className={classNames(
                    this.props.className,
                    styles.menuBar
                )}
            >
                <div className={styles.mainMenu}>
                    <div className={styles.fileGroup}>
                        {/* tw: display compile errors */}
                        {this.props.compileErrors.length > 0 && <div>
                            <div
                                className={classNames(styles.menuBarItem, styles.hoverable, {
                                    [styles.active]: this.props.errorsMenuOpen
                                })}
                                onMouseUp={this.props.onClickErrors}
                            >
                                <div className={classNames(styles.errorsMenu)}>
                                    <img
                                        className={styles.menuIcon}
                                        src={errorIcon}
                                    />
                                    <img
                                        className={styles.errorsCaret}
                                        src={dropdownCaret}
                                    />
                                </div>
                                <MenuBarMenu
                                    className={classNames(styles.menuBarMenu)}
                                    open={this.props.errorsMenuOpen}
                                    place="right"
                                    onRequestClose={this.props.onRequestCloseErrors}
                                >
                                    <MenuSection>
                                        <MenuItem>
                                            <FormattedMessage
                                                defaultMessage="Some scripts could not be compiled."
                                                description="Text in error menu"
                                                id="tw.menuBar.reportError1"
                                            />
                                        </MenuItem>
                                    </MenuSection>
                                    <MenuSection>
                                        {this.props.compileErrors.map(({ id, sprite, error }) => (
                                            <MenuItem key={id}>
                                                {intl.formatMessage(twMessages.compileError, {
                                                    sprite,
                                                    error
                                                })}
                                            </MenuItem>
                                        ))}
                                    </MenuSection>
                                </MenuBarMenu>
                            </div>
                        </div>}
                        {/* tw: theme toggler */}
                        {this.props.onClickTheme && (
                            <div
                                aria-label={themeName}
                                className={classNames(styles.menuBarItem, styles.hoverable)}
                                title={themeName}
                                onMouseUp={this.props.onClickTheme}
                            >
                                <img
                                    className={styles.menuIcon}
                                    src={themeIcon}
                                    draggable={false}
                                />
                            </div>
                        )}
                        <div
                            aria-label={settingsName}
                            className={classNames(styles.menuBarItem, styles.hoverable, {
                                [styles.active]: this.props.settingsMenuOpen
                            })}
                            title={settingsName}
                            onMouseUp={this.props.onClickSettingsMenu}
                        >
                            <span
                                className={styles.menuIcon}
                                dangerouslySetInnerHTML={{__html: menuIconMarkup('settings')}}
                            />
                            <MenuBarMenu
                                className={classNames(styles.menuBarMenu)}
                                open={this.props.settingsMenuOpen}
                                place="right"
                                onRequestClose={this.props.onRequestCloseSettings}
                            >
                                <MenuItem onClick={this.props.onClickSettings}>
                                    <FormattedMessage
                                        defaultMessage="Game settings"
                                        description="Menu bar item for the project's gameplay settings"
                                        id="pm.menuBar.moreSettings"
                                    />
                                </MenuItem>
                                {this.props.onClickAppSettings && (
                                    <MenuItem onClick={this.handleClickAppSettings}>
                                        <FormattedMessage
                                            defaultMessage="App settings"
                                            description="Menu bar item for the editor's always-on settings"
                                            id="pm.menuBar.appSettings"
                                        />
                                    </MenuItem>
                                )}
                                <MenuSection>
                                    <LanguageMenu />
                                </MenuSection>
                                {this.props.onClickCredits && (
                                    <MenuSection>
                                        <MenuItem onClick={this.handleClickCredits}>
                                            <FormattedMessage
                                                defaultMessage="Credits"
                                                description="Menu bar item for the page with everyone whose work is in the app"
                                                id="tw.footer.credits"
                                            />
                                        </MenuItem>
                                    </MenuSection>
                                )}
                            </MenuBarMenu>
                        </div>
                        {this.props.onClickAddonSettings && (
                            <div
                                aria-label={addonsName}
                                className={classNames(styles.menuBarItem, styles.hoverable)}
                                title={addonsName}
                                onMouseUp={this.props.onClickAddonSettings}
                            >
                                <span
                                    className={styles.menuIcon}
                                    dangerouslySetInnerHTML={{__html: menuIconMarkup('addons')}}
                                />
                            </div>
                        )}
                        <div
                            aria-label={fileName}
                            className={classNames(styles.menuBarItem, styles.hoverable, {
                                [styles.active]: this.props.fileMenuOpen
                            })}
                            title={fileName}
                            onMouseUp={this.props.onClickFile}
                        >
                            <span
                                className={styles.menuIcon}
                                dangerouslySetInnerHTML={{__html: menuIconMarkup('file')}}
                            />
                            <MenuBarMenu
                                className={classNames(styles.menuBarMenu)}
                                open={this.props.fileMenuOpen}
                                place="right"
                                onRequestClose={this.props.onRequestCloseFile}
                            >
                                <MenuSection>
                                    <MenuItem
                                        onClick={this.handleClickNew}
                                    >
                                        {newProjectMessage}
                                    </MenuItem>
                                </MenuSection>
                                {this.props.onClickNewWindow && (
                                    <MenuItem
                                        onClick={this.handleClickNewWindow}
                                    >
                                        <FormattedMessage
                                            defaultMessage="New window"
                                            // eslint-disable-next-line max-len
                                            description="Part of desktop app. Menu bar item that creates a new window."
                                            id="tw.menuBar.newWindow"
                                        />
                                    </MenuItem>
                                )}
                                <MenuSection>
                                    <MenuItem
                                        onClick={this.props.onStartSelectingFileUpload}
                                    >
                                        {intl.formatMessage(sharedMessages.loadFromComputerTitle)}
                                    </MenuItem>
                                    <SB3Downloader>{(_className, _downloadProject, extended) => (
                                        <React.Fragment>
                                            {/* Section 396: "Save" writes to the opened or last saved file
                                                (asks for one the first time), like Ctrl+S */}
                                            <MenuItem onClick={this.getSaveToComputerHandler(extended.smartSave)}>
                                                <FormattedMessage
                                                    defaultMessage="Save"
                                                    description="Title of the button to save trimmed sound" /* the sound editor's translated "Save" */
                                                    id="gui.soundEditor.save"
                                                />
                                            </MenuItem>
                                            {extended.available && (
                                                // eslint-disable-next-line max-len
                                                <MenuItem onClick={this.getSaveToComputerHandler(extended.saveAsNew)}>
                                                    <FormattedMessage
                                                        defaultMessage="Save as..."
                                                        // eslint-disable-next-line max-len
                                                        description="Menu bar item to select a new file to save the project as"
                                                        id="tw.saveAs"
                                                    />
                                                </MenuItem>
                                            )}
                                        </React.Fragment>
                                    )}</SB3Downloader>
                                </MenuSection>
                                {this.props.onClickPackager && (
                                    <MenuSection>
                                        <MenuItem
                                            onClick={this.handleClickPackager}
                                        >
                                            <FormattedMessage
                                                defaultMessage="Package project"
                                                // eslint-disable-next-line max-len
                                                description="Menu bar item to open the current project in the packager"
                                                id="tw.menuBar.package"
                                            />
                                        </MenuItem>
                                    </MenuSection>
                                )}
                                <MenuSection>
                                    <MenuItem onClick={this.handleClickRestorePoints}>
                                        <FormattedMessage
                                            defaultMessage="Restore points"
                                            description="Menu bar item to manage restore points"
                                            id="tw.menuBar.restorePoints"
                                        />
                                    </MenuItem>
                                    <DeletionRestorer>{(handleRestore, { restorable, deletedItem }) => (
                                        <MenuItem
                                            className={classNames({ [styles.disabled]: !restorable })}
                                            onClick={this.handleRestoreOption(handleRestore)}
                                        >
                                            {this.restoreOptionMessage(deletedItem)}
                                        </MenuItem>
                                    )}</DeletionRestorer>
                                </MenuSection>
                                <MenuSection>
                                    <MenuItem onClick={this.handleClickDownloadLogs}>
                                        <FormattedMessage
                                            defaultMessage="Download Logs"
                                            description="Menu bar button to download all logs stored by the browser."
                                            id="pm.menuBar.downloadLogs"
                                        />
                                    </MenuItem>
                                </MenuSection>
                            </MenuBarMenu>
                        </div>
                    </div>
                    {/* Section 396: project title field removed; the window buttons sit at the bar's right end */}
                </div>
            </Box>
        );
    }
}

MenuBar.propTypes = {
    className: PropTypes.string,
    compileErrors: PropTypes.arrayOf(PropTypes.shape({
        sprite: PropTypes.string,
        error: PropTypes.string,
        id: PropTypes.number
    })),
    confirmReadyToReplaceProject: PropTypes.func,
    errorsMenuOpen: PropTypes.bool,
    fileMenuOpen: PropTypes.bool,
    handleSaveProject: PropTypes.func,
    intl: intlShape,
    locale: PropTypes.string.isRequired,
    onClickAddonSettings: PropTypes.func,
    onClickAppSettings: PropTypes.func,
    onClickCredits: PropTypes.func,
    onClickErrors: PropTypes.func,
    onClickFile: PropTypes.func,
    onClickNew: PropTypes.func,
    onClickNewWindow: PropTypes.func,
    onClickPackager: PropTypes.func,
    onClickRestorePoints: PropTypes.func,
    onClickSettings: PropTypes.func,
    onClickSettingsMenu: PropTypes.func,
    onClickTheme: PropTypes.func,
    onRequestCloseErrors: PropTypes.func,
    onRequestCloseFile: PropTypes.func,
    onRequestCloseSettings: PropTypes.func,
    onStartSelectingFileUpload: PropTypes.func,
    settingsMenuOpen: PropTypes.bool
};

const mapStateToProps = state => ({
    compileErrors: state.scratchGui.tw.compileErrors,
    errorsMenuOpen: errorsMenuOpen(state),
    fileMenuOpen: fileMenuOpen(state),
    locale: state.locales.locale,
    settingsMenuOpen: settingsMenuOpen(state)
});

const mapDispatchToProps = dispatch => ({
    onClickFile: () => dispatch(openFileMenu()),
    onRequestCloseFile: () => dispatch(closeFileMenu()),
    onClickSettingsMenu: () => dispatch(openSettingsMenu()),
    onRequestCloseSettings: () => dispatch(closeSettingsMenu()),
    onClickErrors: () => dispatch(openErrorsMenu()),
    onRequestCloseErrors: () => dispatch(closeErrorsMenu()),
    onClickNew: () => {
        dispatch(requestNewProject());
        dispatch(setFileHandle(null));
    },
    onClickRestorePoints: () => dispatch(openRestorePointModal()),
    onClickSettings: () => {
        dispatch(openSettingsModal());
        dispatch(closeSettingsMenu());
    }
});

export default compose(
    injectIntl,
    MenuBarHOC,
    connect(
        mapStateToProps,
        mapDispatchToProps
    )
)(MenuBar);
