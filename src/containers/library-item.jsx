import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import localforage from 'localforage';
import {injectIntl, intlShape, defineMessages} from 'react-intl';

import LibraryItemComponent from '../components/library-item/library-item.jsx';

class LibraryItem extends React.PureComponent {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleBlur',
            'handleClick',
            'handleFavoriteClick',
            'handleFocus',
            'handleKeyPress',
            'handleMouseEnter',
            'handleMouseLeave',
            'handlePlay',
            'handleStop',
            'processFavoriteClick'
        ]);
    }
    handleBlur (id) {
        this.handleMouseLeave(id);
    }
    handleClick (e) {
        if (e.target.dataset && e.target.dataset.clearclick === 'true') {
            return;
        }
        if (e.target.parentElement.dataset && e.target.parentElement.dataset.clearclick === 'true') {
            return;
        }
        
        if (e.target.closest('a')) {
            // Allow clicking on links inside the item
            return;
        }

        if (!this.props.disabled) {
            if (this.props.href) {
                window.open(this.props.href);
            } else {
                this.props.onSelect(this.props.id, e);
            }
        }
        e.preventDefault();
    }
    handleFavoriteClick (...args) {
        this.processFavoriteClick(...args);
    }
    handleFocus (id) {
        if (!this.props.showPlayButton) {
            this.handleMouseEnter(id);
        }
    }
    handleKeyPress (e) {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            this.props.onSelect(this.props.id);
        }
    }
    handleMouseEnter () {
        // only show hover effects on the item if not showing a play button
        if (!this.props.showPlayButton) {
            this.props.onMouseEnter(this.props.id);
        }
    }
    handleMouseLeave () {
        // only show hover effects on the item if not showing a play button
        if (!this.props.showPlayButton) {
            this.props.onMouseLeave(this.props.id);
        }
    }
    handlePlay () {
        this.props.onMouseEnter(this.props.id);
    }
    handleStop () {
        this.props.onMouseLeave(this.props.id);
    }

    async processFavoriteClick (alreadyFavorite) {
        const id = "pm:favorited_extensions";
        let favorites = [];
        const _saved = await localforage.getItem(id);
        if (_saved) {
            favorites = _saved;
        }

        if (!alreadyFavorite) {
            // add to favorites
            favorites.push(this.props.extensionId);
        } else {
            // remove from favorites
            favorites = favorites.filter(item => {
                return item !== this.props.extensionId;
            });
        }

        await localforage.setItem(id, favorites);

        // update on library.jsx
        this.props.onFavoriteUpdated();
    }

    render () {
        return (
            <LibraryItemComponent
                intl={this.props.intl}
                bluetoothRequired={this.props.bluetoothRequired}
                collaborator={this.props.collaborator}
                credits={this.props.credits}
                extDeveloper={this.props.extDeveloper}
                eventSubmittor={this.props.eventSubmittor}
                extraLabels={this.props.extraLabels}
                description={this.props.description}
                descriptionDetails={this.props.descriptionDetails}
                descriptionSummary={this.props.descriptionSummary}
                disabled={this.props.disabled}
                isNew={this.props.isNew}
                extensionId={this.props.extensionId}
                featured={this.props.featured}
                hidden={this.props.hidden}
                iconURL={this.props.iconRawURL}
                overlayURL={this.props.overlayURL}
                styleForSound={this.props.styleForSound}
                soundType={this.props.soundType}
                soundLength={this.props.soundLength}
                id={this.props.id}
                incompatibleWithScratch={this.props.incompatibleWithScratch}
                internetConnectionRequired={this.props.internetConnectionRequired}
                isPlaying={this.props.isPlaying}
                name={this.props.name}
                showPlayButton={this.props.showPlayButton}

                favoritable={this.props.favoritable}
                favorited={this.props.favorited}
                used={this.props.used}
                difficulty={this.props.difficulty}
                network={this.props.network}
                onFavoriteClick={this.handleFavoriteClick}

                onBlur={this.handleBlur}
                onClick={this.handleClick}
                onFocus={this.handleFocus}
                onKeyPress={this.handleKeyPress}
                onMouseEnter={this.handleMouseEnter}
                onMouseLeave={this.handleMouseLeave}
                onPlay={this.handlePlay}
                onStop={this.handleStop}
            />
        );
    }
}

LibraryItem.propTypes = {
    intl: intlShape,
    bluetoothRequired: PropTypes.bool,
    collaborator: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.node
    ]),
    extDeveloper: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.node
    ]),
    credits: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.node
    ]),
    eventSubmittor: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.node
    ]),
    extraLabels: PropTypes.arrayOf(
        PropTypes.shape({
            name: PropTypes.oneOfType([
                PropTypes.string,
                PropTypes.node
            ]),
            value: PropTypes.oneOfType([
                PropTypes.string,
                PropTypes.node
            ]),
        })
    ),
    description: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.node
    ]),
    descriptionDetails: PropTypes.string,
    descriptionSummary: PropTypes.string,
    disabled: PropTypes.bool,
    extensionId: PropTypes.string,
    href: PropTypes.string,
    featured: PropTypes.bool,
    isNew: PropTypes.bool,
    hidden: PropTypes.bool,
    iconRawURL: PropTypes.string,
    overlayURL: PropTypes.string,
    styleForSound: PropTypes.bool,
    soundType: PropTypes.string,
    soundLength: PropTypes.number,
    id: PropTypes.number.isRequired,
    incompatibleWithScratch: PropTypes.bool,
    internetConnectionRequired: PropTypes.bool,
    isPlaying: PropTypes.bool,
    name: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.node
    ]),
    onMouseEnter: PropTypes.func.isRequired,
    onMouseLeave: PropTypes.func.isRequired,
    onSelect: PropTypes.func.isRequired,
    showPlayButton: PropTypes.bool,
    favoritable: PropTypes.bool,
    favorited: PropTypes.bool,
    used: PropTypes.bool,
    difficulty: PropTypes.number,
    network: PropTypes.oneOf(['required', 'partial', 'optional']),
    onFavoriteUpdated: PropTypes.func,
};

export default injectIntl(LibraryItem);
