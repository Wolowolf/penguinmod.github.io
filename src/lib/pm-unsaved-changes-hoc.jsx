import React from 'react';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';

/**
 * Higher Order Component that asks before the window closes or reloads while the project has unsaved changes.
 * @param {React.Component} WrappedComponent the component to add this to
 * @returns {React.Component} WrappedComponent with the question added
 */
const UnsavedChangesHOC = function (WrappedComponent) {
    class UnsavedChangesComponent extends React.Component {
        componentDidMount () {
            window.onbeforeunload = e => {
                if (!this.props.projectChanged) return;
                // both ways of asking may be necessary
                e.returnValue = true;
                return true;
            };
        }
        componentWillUnmount () {
            window.onbeforeunload = null;
        }
        render () {
            const {
                projectChanged, // eslint-disable-line no-unused-vars
                ...componentProps
            } = this.props;
            return <WrappedComponent {...componentProps} />;
        }
    }
    UnsavedChangesComponent.propTypes = {
        projectChanged: PropTypes.bool
    };
    return connect(
        state => ({projectChanged: state.scratchGui.projectChanged}),
        () => ({})
    )(UnsavedChangesComponent);
};

export default UnsavedChangesHOC;
