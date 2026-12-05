// Adapted from the Custom Styles extension by TheShovel (MIT): the styles come from this addon's
// settings instead of blocks, and apply to every project shown in the editor. Only a setting that
// differs from its default adds a style, so the defaults are the editor's own look in both themes.
import manifest from "./_manifest_entry.js";

const monitorRoot = 'div[class^="monitor_monitor-container_"]';
const monitorValue = 'div[class^="monitor_value_"]';
const monitorValueLarge = 'div[class^="monitor_large-value_"]';
const monitorListHeader = 'div[class^="monitor_list-header_"]';
const monitorListFooter = 'div[class^="monitor_list-footer_"]';
const monitorListInput = 'input[class^="monitor_list-input_"]';
const monitorRowValueOuter = 'div[class^="monitor_list-value_"]';
const monitorRowsInner = 'div[class^="monitor_list-body_"]';
const monitorRowsScroller = 'div[class^="monitor_list-body_"] > .ReactVirtualized__List';
const monitorRowIndex = 'div[class^="monitor_list-index_"]';
const askBoxBG = 'div[class^="question_question-container_"]';
const askBoxButton = 'button[class^="question_question-submit-button_"]';
const askBoxInner = '[class^="question_question-container_"] input[class^="input_input-form_"]';
const askBoxText = '[class^="question_question-container_"] div[class^="question_question-label_"]';
const askBoxBorderMain =
  '[class^="question_question-input_"] input:focus, [class^="question_question-input_"] input:hover';
const askBoxBorderOuter = '[class^="question_question-input_"] > input:focus';

export default async function ({ addon }) {
  const stylesheet = document.createElement("style");
  stylesheet.className = "sa-custom-styles";
  // end of <body> for higher precedence than other sheets
  document.body.appendChild(stylesheet);

  const defaults = new Map(manifest.settings.map((setting) => [setting.id, setting.default]));

  const applyCSS = () => {
    // "property: value" for a changed setting, otherwise nothing
    const decl = (id, property, unit = "", important = true) => {
      const value = addon.settings.get(id);
      if (value === defaults.get(id)) return "";
      return `${property}: ${value}${unit}${important ? " !important" : ""};`;
    };
    let css = "";
    const rule = (selector, ...declarations) => {
      const body = declarations.join("");
      if (body) css += `${selector} { ${body} }`;
    };
    rule(`${monitorRoot}, ${monitorRowIndex}`, decl("monitor-text", "color"));
    rule(monitorRoot,
      decl("monitor-background", "background", "", false), decl("monitor-border", "border-color", "", false),
      decl("monitor-border-width", "border-width", "px", false), decl("monitor-roundness", "border-radius", "px"),
      decl("slider", "accent-color"));
    rule(`${monitorValue}, ${monitorValueLarge}`, decl("value-background", "background"), decl("value-text", "color"));
    rule(monitorValue, decl("value-roundness", "border-radius", "px"));
    // Font and text size without !important, so the Variables & Lists font blocks (inline styles) still win per monitor
    const font = addon.settings.get("monitor-font");
    if (font !== "editor") css += `${monitorRoot}, ${monitorListInput} { font-family: "${font}", sans-serif; }`;
    const size = addon.settings.get("monitor-text-size") / 100;
    if (size !== 1) {
      css += `${monitorRoot}, ${monitorListHeader}, ${monitorListFooter}, ${monitorListInput} { font-size: calc(0.75rem * ${size}); }`;
      css += `${monitorValueLarge} { font-size: calc(1rem * ${size}); }`;
    }
    rule(monitorListHeader, decl("list-header", "background", "", false));
    rule(monitorListFooter, decl("list-footer", "background", "", false));
    rule(monitorRowValueOuter, decl("list-value-background", "background"), decl("list-value-text", "color"),
      decl("list-value-roundness", "border-radius", "px"));
    if (addon.settings.get("list-scrolling") === "disabled") css += `${monitorRowsScroller} { overflow: hidden !important; }`;
    rule(askBoxBG, decl("ask-background", "background"), decl("ask-border-width", "border-width", "px"),
      decl("ask-roundness", "border-radius", "px"));
    rule(askBoxText, decl("ask-question", "color"));
    rule(askBoxInner, decl("ask-input-background", "background"), decl("ask-input-text", "color"),
      decl("ask-input-border", "border-color"), decl("ask-input-border-width", "border-width", "px"),
      decl("ask-input-roundness", "border-radius", "px"));
    rule(`${askBoxBorderMain}, ${askBoxBorderOuter}`, decl("ask-input-border", "border-color"));
    rule(askBoxButton, decl("ask-button", "background-color", "", false), decl("ask-button-roundness", "border-radius", "px"));
    stylesheet.textContent = css;
  };

  applyCSS();
  addon.settings.addEventListener("change", applyCSS);
}
