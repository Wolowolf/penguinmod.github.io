import React from 'react';
import ReactDOM from 'react-dom';
import PropTypes from 'prop-types';
import appTarget from '../app-target';
import '../../lib/pm-page-theme.js';
import '../../lib/normalize.css';
import styles from './credits.css';
import names from './users';

/* eslint-disable react/jsx-no-literals */

document.documentElement.lang = 'en';

const Link = ({href, children}) => (
    <a
        href={href}
        target="_blank"
        rel="noreferrer"
    >{children}</a>
);
Link.propTypes = {
    href: PropTypes.string.isRequired,
    children: PropTypes.node
};

const Names = ({list}) => (
    <p className={styles.names}>
        {list.map((entry, index) => (
            <React.Fragment key={index}>
                {index > 0 && ', '}
                {typeof entry === 'string' ? entry : <Link href={entry.href}>{entry.text}</Link>}
            </React.Fragment>
        ))}
    </p>
);
Names.propTypes = {
    list: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.object])).isRequired
};

const Credits = () => (
    <main className={styles.main}>
        <h1>Credits</h1>
        <p>
            This app is based on PenguinMod, which is based on TurboWarp, which is based on Scratch. All three are
            free software made by many people. Thank you to all of them. They did not make this app, do not support
            it and are not responsible for it.
        </p>

        <h2>Scratch</h2>
        <p>
            Scratch is a project of the Scratch Foundation and was developed by the Lifelong Kindergarten Group at the
            MIT Media Lab, with the work of many contributors. Its source code
            is at <Link href="https://github.com/scratchfoundation">github.com/scratchfoundation</Link>.
        </p>

        <h2>TurboWarp</h2>
        <p>
            TurboWarp was made by GarboMuffin and many volunteers. More than 100 people helped to translate it and its
            addons. Its source code is at <Link href="https://github.com/TurboWarp">github.com/TurboWarp</Link>.
        </p>
        <h3>Extensions</h3>
        <Names list={names.extensionDevelopers} />

        <h2>Scratch Addons</h2>
        <p>
            Most addons are from Scratch Addons
            (<Link href="https://github.com/ScratchAddons/ScratchAddons">github.com/ScratchAddons</Link>). The addon
            settings name the authors of each one.
        </p>
        <Names list={names.addonDevelopers} />

        <h2>PenguinMod</h2>
        <p>Its source code is at <Link href="https://github.com/PenguinMod">github.com/PenguinMod</Link>.</p>
        <h3>Developers</h3>
        <Names list={names.pmDevelopers} />
        <h3>Contributors</h3>
        <Names list={names.pmPullRequestDevelopers} />
        <h3>Server</h3>
        <Names list={names.pmApiDevelopers} />
        <h3>Extensions</h3>
        <Names list={names.pmExtensionDevelopers} />
        <h3>Translators</h3>
        <Names list={names.pmTranslators} />
        <h3>Costumes</h3>
        <Names list={names.pmCostumeSubmittors} />
        <h3>Sounds</h3>
        <Names list={names.pmSoundSubmittors} />
        <h3>Supporters</h3>
        <Names list={names.pmSupporters} />

        <h2>Other projects</h2>
        <p>PenguinMod also contains code from:</p>
        <Names list={names.pmCodeUsedFrom} />
        <p>
            The &quot;Center&quot; button of the costume editor is by Cubester
            (<Link href="https://github.com/Nitro-Bolt/scratch-paint">Nitro-Bolt</Link>).
        </p>
    </main>
);

ReactDOM.render((
    <Credits />
), appTarget);
