/**
 * @fileoverview
 * Section 396: the menu bar's icons (settings, addons, file, record). Straight single-tone paths drawn in
 * currentColor, so they take the ink of the bar they sit in. Shared by the menu bar and the
 * mediarecorder addon's record button.
 */

const paths = {
    settings: 'M19.02 9.36L22.29 9.91L22.29 14.09L19.02 14.64L18.83 15.1L20.75 17.8L17.8 20.75L15.1 18.83L14.64 19.02L14.09 22.29L9.91 22.29L9.36 19.02L8.9 18.83L6.2 20.75L3.25 17.8L5.17 15.1L4.98 14.64L1.71 14.09L1.71 9.91L4.98 9.36L5.17 8.9L3.25 6.2L6.2 3.25L8.9 5.17L9.36 4.98L9.91 1.71L14.09 1.71L14.64 4.98L15.1 5.17L17.8 3.25L20.75 6.2L18.83 8.9ZM15.23 13.34L15.23 10.66L13.34 8.77L10.66 8.77L8.77 10.66L8.77 13.34L10.66 15.23L13.34 15.23Z',
    addons: 'M3 7h5V3h5v4h5v5h3v5h-3v5H3z',
    file: 'M2 4h7l2 2h11v15H2z',
    record: 'M2 6h13v12H2zM16 10l6-4v12l-6-4z'
};

/**
 * @param {string} name settings, addons, file or record
 * @returns {string} the icon's SVG markup
 */
const menuIconMarkup = name => `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" ` +
    `fill-rule="evenodd" aria-hidden="true"><path d="${paths[name]}"/></svg>`;

export default menuIconMarkup;
