import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import VM from 'scratch-vm';
import { defineMessages, injectIntl, intlShape } from 'react-intl';
import log from '../lib/log';

import extensionLibraryContent from '../lib/libraries/extensions/index.jsx';
import extensionTags from '../lib/libraries/extension-tags';
import {categoryTagOf, categoryPositionOf} from '../lib/libraries/extension-categories';
import {difficultyOf} from '../lib/libraries/extension-difficulty';
import {networkOf} from '../lib/libraries/extension-network';
import {newTextOf} from '../lib/libraries/extension-texts';

import LibraryComponent from '../components/library/library.jsx';
import extensionIcon from '../components/action-menu/icon--sprite.svg';

const messages = defineMessages({
    extensionTitle: {
        defaultMessage: 'Choose an Extension',
        description: 'Heading for the extension library',
        id: 'gui.extensionLibrary.chooseAnExtension'
    },
    libraryHeader: {
        defaultMessage: 'Extensions',
        description: 'Header for the extension picker',
        id: 'pm.costumeLibrary.extensionsHeader'
    }
});

class ExtensionLibrary extends React.PureComponent {
    constructor(props) {
        super(props);
        bindAll(this, [
            'handleItemSelect'
        ]);
        this.loading = new Set();
    }

    componentWillUnmount() {
        this.unmounted = true;
    }

    async handleItemSelect(item) {
        const extensionId = item.extensionId;
        if (!item.disabled) {
            if (this.props.vm.extensionManager.isExtensionLoaded(extensionId)) {
                this.props.onCategorySelected(extensionId);
            } else if (!this.loading.has(extensionId)) {
                // A second click while it loads does nothing; the tile's checkmark appears once it is added.
                this.loading.add(extensionId);
                this.props.vm.extensionManager.loadExtension(extensionId)
                    .finally(() => this.loading.delete(extensionId))
                    .then(() => {
                        this.props.onCategorySelected(extensionId);
                        if (!this.unmounted) this.forceUpdate();
                    })
                    .catch(err => {
                        log.error(err);
                        // eslint-disable-next-line no-alert
                        alert(err);
                    });
            }
        }
    }
    render() {
        const extensionManager = this.props.vm.extensionManager;
        const extensionLibraryThumbnailData = extensionLibraryContent.map(extension => ({
            rawURL: extension.iconURL || extensionIcon,
            disabled: extension.disabled && !this.props.liveTest,
            ...extension,
            tags: [].concat(categoryTagOf(extension.extensionId) || []),
            categoryPosition: categoryPositionOf(extension.extensionId),
            difficulty: difficultyOf(extension.extensionId),
            network: networkOf(extension.extensionId),
            newText: newTextOf(extension.extensionId),
            used: extensionManager.isExtensionLoaded(extension.extensionId)
        }));
        return (
            <LibraryComponent
                data={extensionLibraryThumbnailData}
                filterable={true}
                tags={extensionTags}
                id="extensionLibrary"
                actor="ExtensionLibrary"
                header={this.props.intl.formatMessage(messages.libraryHeader)}
                title={this.props.intl.formatMessage(messages.extensionTitle)}
                visible={this.props.visible}
                onItemSelected={this.handleItemSelect}
                onRequestClose={this.props.onRequestClose}
            />
        );
    }
}

ExtensionLibrary.propTypes = {
    intl: intlShape.isRequired,
    onCategorySelected: PropTypes.func,
    onRequestClose: PropTypes.func,
    visible: PropTypes.bool,
    vm: PropTypes.instanceOf(VM).isRequired // eslint-disable-line react/no-unused-prop-types
};

export default injectIntl(ExtensionLibrary);
