// Redraws the block palette from the editor's own toolbox, keeping the scroll position in the open category.
// While the code area is hidden, the redraw waits until it is shown again. `afterRedraw` runs after each redraw.
// Used by addons whose settings change how palette blocks look (single-modular-blocks, block-wording).
export default function paletteRefresher(addon, Blockly, afterRedraw) {
    let pending = false;
    const refresh = () => {
        const workspace = Blockly.getMainWorkspace();
        const state = addon.tab.redux.state.scratchGui;
        const xml = state.toolbox.toolboxXML;
        if (!workspace || !workspace.toolbox_ || !xml) return;
        if (state.editorTab.activeTabIndex !== 0) {
            pending = true;
            return;
        }
        pending = false;
        const toolbox = workspace.toolbox_;
        const categoryId = toolbox.getSelectedCategoryId();
        const offset = toolbox.getCategoryScrollOffset();
        workspace.updateToolbox(xml);
        const length = toolbox.getCategoryLengthById(categoryId);
        toolbox.setFlyoutScrollPos(toolbox.getCategoryPositionById(categoryId) + Math.min(offset, length));
        if (afterRedraw) afterRedraw(workspace);
    };
    addon.tab.redux.addEventListener('statechanged', e => {
        if (pending && e.detail.action.type === 'scratch-gui/navigation/ACTIVATE_TAB' && e.detail.action.activeTabIndex === 0) {
            setTimeout(refresh);
        }
    });
    return refresh;
}
