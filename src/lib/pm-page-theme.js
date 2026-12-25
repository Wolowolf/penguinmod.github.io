// The look of a page without the editor (addon settings, credits): light or dark like the editor, the colours of the
// "Theme colors" addon and whole-pixel thin lines. Importing it sets the page up; the export is 'dark' or 'light'.
import {getInitialDarkMode} from './tw-theme-hoc.jsx';
import {themeColorsCSS, applyThemeColors} from './pm-theme-colors.js';
import SettingsStore from '../addons/settings-store-singleton';

const theme = getInitialDarkMode() ? 'dark' : 'light';
document.body.setAttribute('theme', theme);

// Desktop fork (section 217)
const themeColorsStylesheet = document.createElement('style');
document.head.appendChild(themeColorsStylesheet);
const applyPageThemeColors = () => {
    applyThemeColors(themeColorsStylesheet,
        themeColorsCSS(id => SettingsStore.getAddonSetting('theme-colors', id)));
};
applyPageThemeColors();
SettingsStore.addEventListener('setting-changed', applyPageThemeColors);
SettingsStore.addEventListener('addon-changed', applyPageThemeColors);

// Section 342: thin lines are whole screen pixels at every display scale and zoom, as in the editor
// (there set by scratch-blocks, which these pages do not load)
const setHairline = () => {
    const ratio = window.devicePixelRatio || 1;
    document.documentElement.style.setProperty('--pm-hairline', `${Math.max(1, Math.round(ratio)) / ratio}px`);
    window.matchMedia(`(resolution: ${ratio}dppx)`).addEventListener('change', setHairline, {once: true});
};
setHairline();

export default theme;
