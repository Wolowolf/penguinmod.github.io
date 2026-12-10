import React from 'react';
import PropTypes from 'prop-types';
import styles from './monitor.css';

const LargeMonitor = ({categoryColor, value, valueRef}) => (
    <div className={styles.largeMonitor}>
        <div
            className={styles.largeValue}
            ref={valueRef}
            style={{background: categoryColor}}
        >
            {String(value)}
        </div>
    </div>
);

LargeMonitor.propTypes = {
    categoryColor: PropTypes.string,
    value: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.number
    ]),
    valueRef: PropTypes.func
};

export default LargeMonitor;
