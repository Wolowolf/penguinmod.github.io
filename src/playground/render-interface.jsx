/**
 * Copyright (C) 2021 Thomas Weber
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3 as
 * published by the Free Software Foundation.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import {APP_NAME} from '../lib/brand.js';
import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {compose} from 'redux';
import {defineMessages, injectIntl, intlShape} from 'react-intl';
import AppStateHOC from '../lib/app-state-hoc.jsx';
import ErrorBoundaryHOC from '../lib/error-boundary-hoc.jsx';
import TWThemeHOC from '../lib/tw-theme-hoc.jsx';
import TWPackagerIntegrationHOC from '../lib/tw-packager-integration-hoc.jsx';
import SettingsStore from '../addons/settings-store-singleton';
import GUI from '../containers/gui.jsx';
import AddonChannels from '../addons/channels';
import runAddons from '../addons/entry';

import styles from './interface.css';

// the other pages of the app; the addon settings page shows the always-on addons as App Settings with ?app
const openPage = page => window.open(`${process.env.ROOT}${page}`);
const handleClickAddonSettings = () => openPage('addons.html');
const handleClickAppSettings = () => openPage('addons.html?app');
const handleClickCredits = () => openPage('credits.html');

const messages = defineMessages({
    defaultTitle: {
        defaultMessage: 'Editor',
        description: 'Title of homepage',
        id: 'pm.guiDefaultTitle'
    }
});

if (AddonChannels.reloadChannel) {
    AddonChannels.reloadChannel.addEventListener('message', () => {
        location.reload();
    });
}

if (AddonChannels.changeChannel) {
    AddonChannels.changeChannel.addEventListener('message', e => {
        SettingsStore.setStoreWithVersionCheck(e.data);
    });
}

runAddons();

class Interface extends React.Component {
    constructor (props) {
        super(props);
        this.handleUpdateProjectTitle = this.handleUpdateProjectTitle.bind(this);
    }
    handleUpdateProjectTitle (title, isDefault) {
        if (isDefault || !title) {
            document.title = `${APP_NAME} - ${this.props.intl.formatMessage(messages.defaultTitle)}`;
        } else {
            document.title = `${title} - ${APP_NAME}`;
        }
    }
    render () {
        const {
            intl, // eslint-disable-line no-unused-vars
            ...props
        } = this.props;
        return (
            <div className={classNames(styles.container, styles.editor)}>
                <div className={styles.center}>
                    <GUI
                        backpackVisible
                        backpackHost="_local_"
                        basePath={process.env.ROOT}
                        onClickAddonSettings={handleClickAddonSettings}
                        onClickAppSettings={handleClickAppSettings}
                        onClickCredits={handleClickCredits}
                        onUpdateProjectTitle={this.handleUpdateProjectTitle}
                        {...props}
                    />
                </div>
            </div>
        );
    }
}

Interface.propTypes = {
    intl: intlShape,
    onClickTheme: PropTypes.func
};

const WrappedInterface = compose(
    AppStateHOC,
    ErrorBoundaryHOC('TW Interface'),
    TWThemeHOC,
    TWPackagerIntegrationHOC,
    injectIntl
)(Interface);

export default WrappedInterface;
