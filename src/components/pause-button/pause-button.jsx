import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';

import styles from './pause-button.css';

const PauseButtonComponent = function (props) {
    const {
        running,
        paused,
        className,
        onClick,
        title,
        ...componentProps
    } = props;
    return (
        <button
            className={classNames(
                className,
                styles.pauseBtn,
                {
                    [styles.isRunning]: running,
                    [styles.isPaused]: paused
                }
            )}
            type="button"
            title={title}
            aria-label={title}
            disabled={!running && !paused}
            onClick={onClick}
            // tw: also fire click when opening context menu (right click on all systems and alt+click on chromebooks)
            onContextMenu={onClick}
            {...componentProps}
        />
    );
};
PauseButtonComponent.propTypes = {
    running: PropTypes.bool,
    paused: PropTypes.bool,
    className: PropTypes.string,
    onClick: PropTypes.func.isRequired,
    title: PropTypes.string
};
PauseButtonComponent.defaultProps = {
    running: false,
    paused: false,
    title: 'Pause'
};
export default PauseButtonComponent;
