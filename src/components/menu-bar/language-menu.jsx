import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';

import locales from '@turbowarp/scratch-l10n';
import {selectLocale} from '../../reducers/locales';
import {MenuItem} from '../menu/menu.jsx';

import styles from './menu-bar.css';

// Section 396: the language picker, in the settings menu under "App settings". Each interface language
// shows the flag of the country where it is mainly spoken (flags/, from flag-icons, MIT; es, rs, ht are the
// plain civil flags and ku the Kurdistan flag, drawn here). The flag files load only when shown.
const flagOf = {
    'am': 'et', 'id': 'id', 'bn': 'bd', 'bg': 'bg', 'cs': 'cz', 'de': 'de', 'el': 'gr', 'en': 'gb',
    'es': 'es', 'fr': 'fr', 'ko': 'kr', 'ha': 'ng', 'hy': 'am', 'hi': 'in', 'zu': 'za', 'it': 'it',
    'ka': 'ge', 'sw': 'tz', 'ht': 'ht', 'ku': 'ku', 'hu': 'hu', 'nl': 'nl', 'ja': 'jp', 'nb': 'no',
    'or': 'in', 'th': 'th', 'km': 'kh', 'pl': 'pl', 'pt': 'pt', 'pt-br': 'br', 'ro': 'ro', 'ru': 'ru',
    'sl': 'si', 'sr': 'rs', 'fi': 'fi', 'sv': 'se', 'vi': 'vn', 'tr': 'tr', 'uk': 'ua', 'zh-cn': 'cn',
    'zh-tw': 'tw'
};
const flagFiles = require.context('./flags', false, /\.svg$/);
const flagUrl = locale => {
    const country = flagOf[locale];
    if (!country) return null;
    const file = flagFiles(`./${country}.svg`);
    return file.default || file;
};

const Flag = ({locale}) => {
    const src = flagUrl(locale);
    return src ? (
        <img
            alt=""
            className={styles.flag}
            draggable={false}
            src={src}
        />
    ) : <span className={styles.flag} />;
};

Flag.propTypes = {
    locale: PropTypes.string
};

class LanguageMenu extends React.Component {
    constructor (props) {
        super(props);
        this.state = {open: false};
        this.handleToggle = this.handleToggle.bind(this);
    }
    handleToggle () {
        this.setState(state => ({open: !state.open}));
    }
    handleSelect (locale) {
        return () => {
            if (this.props.messagesByLocale[locale]) this.props.onChangeLanguage(locale);
            this.setState({open: false});
        };
    }
    render () {
        const current = this.props.currentLocale;
        return (
            <React.Fragment>
                <MenuItem onClick={this.handleToggle}>
                    <span className={styles.languageRow}>
                        <Flag locale={current} />
                        {locales[current] ? locales[current].name : current}
                    </span>
                </MenuItem>
                {this.state.open && (
                    <li className={styles.languageList}>
                        <ul>
                            {Object.keys(locales).map(locale => (
                                <MenuItem
                                    className={classNames({[styles.languageCurrent]: locale === current})}
                                    key={locale}
                                    onClick={this.handleSelect(locale)}
                                >
                                    <span className={styles.languageRow}>
                                        <Flag locale={locale} />
                                        {locales[locale].name}
                                    </span>
                                </MenuItem>
                            ))}
                        </ul>
                    </li>
                )}
            </React.Fragment>
        );
    }
}

LanguageMenu.propTypes = {
    currentLocale: PropTypes.string.isRequired,
    messagesByLocale: PropTypes.object, // eslint-disable-line react/forbid-prop-types
    onChangeLanguage: PropTypes.func.isRequired
};

const mapStateToProps = state => ({
    currentLocale: state.locales.locale,
    messagesByLocale: state.locales.messagesByLocale
});

const mapDispatchToProps = dispatch => ({
    onChangeLanguage: locale => dispatch(selectLocale(locale))
});

export default connect(mapStateToProps, mapDispatchToProps)(LanguageMenu);
