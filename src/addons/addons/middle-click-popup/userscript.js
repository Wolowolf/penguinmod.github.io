//@ts-check

import WorkspaceQuerier, { QueryResult } from "./WorkspaceQuerier.js";
import { BlockInstance, BlockTypeInfo } from "./BlockTypeInfo.js";

export default async function ({ addon, msg, console }) {
  const Blockly = await addon.tab.traps.getBlockly();
  const vm = addon.tab.traps.vm;

  const PREVIEW_LIMIT = 50;

  const popupRoot = document.body.appendChild(document.createElement("div"));
  popupRoot.classList.add("sa-mcp-root");
  popupRoot.style.display = "none";

  const popupContainer = popupRoot.appendChild(document.createElement("div"));
  popupContainer.classList.add("sa-mcp-container");

  const popupInputContainer = popupContainer.appendChild(document.createElement("div"));
  popupInputContainer.classList.add(addon.tab.scratchClass("input_input-form"));
  popupInputContainer.classList.add("sa-mcp-input-wrapper");

  const popupInputSuggestion = popupInputContainer.appendChild(document.createElement("input"));
  popupInputSuggestion.classList.add("sa-mcp-input-suggestion");

  const popupInput = popupInputContainer.appendChild(document.createElement("input"));
  popupInput.classList.add("sa-mcp-input");
  popupInput.setAttribute("autocomplete", "off");

  const popupPreviewContainer = popupContainer.appendChild(document.createElement("div"));
  popupPreviewContainer.classList.add("sa-mcp-preview-container");

  const popupPreviewScrollbarSVG = popupContainer.appendChild(
    document.createElementNS("http://www.w3.org/2000/svg", "svg")
  );
  popupPreviewScrollbarSVG.classList.add(
    "sa-mcp-preview-scrollbar",
    "blocklyScrollbarVertical",
    "blocklyMainWorkspaceScrollbar"
  );
  popupPreviewScrollbarSVG.style.display = "none";

  const popupPreviewScrollbarBackground = popupPreviewScrollbarSVG.appendChild(
    document.createElementNS("http://www.w3.org/2000/svg", "rect")
  );
  popupPreviewScrollbarBackground.setAttribute("width", "11");
  popupPreviewScrollbarBackground.classList.add("blocklyScrollbarBackground");

  const popupPreviewScrollbarHandle = popupPreviewScrollbarSVG.appendChild(
    document.createElementNS("http://www.w3.org/2000/svg", "rect")
  );
  popupPreviewScrollbarHandle.setAttribute("width", "6");
  popupPreviewScrollbarHandle.setAttribute("x", "2.5");
  popupPreviewScrollbarHandle.classList.add("blocklyScrollbarHandle");

  const popupPreviewBlocks = popupPreviewContainer.appendChild(
    document.createElementNS("http://www.w3.org/2000/svg", "svg")
  );
  popupPreviewBlocks.classList.add("sa-mcp-preview-blocks");

  // One background per result (hover and selection bar, and the part that is grabbed), under the blocks.
  const popupPreviewRows = popupPreviewBlocks.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "g"));

  /**
   * The results are real blocks, drawn by scratch-blocks in a small workspace of their own (made like the
   * palette's), so they look exactly like the blocks in the code area. Made on first use, and again when the
   * code area's workspace was replaced. Like the palette, it uses the code area's variables (so variable and
   * list menus show the chosen one) and keeps unknown ones in its own "potential" variables. So never call its
   * clear() or dispose() while it holds the code area's variables: both would empty them.
   */
  let previewWorkspace = null;
  let previewWorkspaceGroup = null;
  function getPreviewWorkspace() {
    const mainWorkspace = Blockly.getMainWorkspace();
    if (previewWorkspace && previewWorkspace.targetWorkspace === mainWorkspace) return previewWorkspace;
    if (previewWorkspace) {
      previewWorkspace.variableMap_ = new Blockly.VariableMap(previewWorkspace);
      previewWorkspace.dispose();
    }
    previewWorkspace = new Blockly.WorkspaceSvg(
      Object.assign({}, mainWorkspace.getFlyout().workspace_.options, {
        getMetrics: () => null,
        setMetrics: () => {},
      })
    );
    previewWorkspace.isFlyout = true;
    previewWorkspace.targetWorkspace = mainWorkspace;
    previewWorkspace.variableMap_ = mainWorkspace.getVariableMap();
    previewWorkspace.createPotentialVariableMap();
    previewWorkspaceGroup = popupPreviewBlocks.appendChild(previewWorkspace.createDom());
    previewWorkspaceGroup.setAttribute("transform", `scale(${previewScale})`);
    return previewWorkspace;
  }

  function clearPreviews() {
    cancelAnimationFrame(drawFrame);
    drawFrame = 0;
    while (popupPreviewRows.lastChild) popupPreviewRows.removeChild(popupPreviewRows.lastChild);
    if (previewWorkspace) {
      Blockly.Events.disable();
      try {
        for (const block of previewWorkspace.getTopBlocks(false)) block.dispose();
        previewWorkspace.getPotentialVariableMap().clear();
      } finally {
        Blockly.Events.enable();
      }
    }
    queryPreviews.length = 0;
    drawnRows = 0;
    drawnHeight = 0;
  }

  const querier = new WorkspaceQuerier();

  let mousePosition = { x: 0, y: 0 };
  document.addEventListener("mousemove", (e) => {
    mousePosition = { x: e.clientX, y: e.clientY };
  });

  /**
   * @typedef ResultPreview
   * @property {BlockInstance} block
   * @property {((endOnly: boolean) => string)?} autocompleteFactory
   * @property {SVGRectElement?} svgBackground Its row, once the block is drawn
   */
  /** @type {ResultPreview[]} */
  let queryPreviews = [];
  /** @type {QueryResult | null} */
  let queryIllegalResult = null;
  let selectedPreviewIdx = 0;
  /** @type {BlockTypeInfo[]?} */
  let blockTypes = null;
  let limited = false;

  let allowMenuClose = true;
  let popupPosition = null;

  let previewWidth = 0;
  let previewHeight = 0;

  let previewScale = 0;

  let previewMinHeight = 0;
  let previewMaxHeight = 0;

  // Results are drawn top to bottom: what fills the box at once, the rest a few at a time in later frames.
  const ROW_PADDING = 4; // workspace units above and below each block
  const BLOCK_X = 8; // workspace units
  let drawnRows = 0;
  let drawnHeight = 0; // px
  let drawFrame = 0;

  function openPopup() {
    if (addon.self.disabled) return;

    // Don't show the menu if we're not in the code editor
    if (addon.tab.redux.state.scratchGui.editorTab.activeTabIndex !== 0) return;

    blockTypes = BlockTypeInfo.getBlocks(Blockly, vm, Blockly.getMainWorkspace(), msg);
    querier.indexWorkspace([...blockTypes]);
    blockTypes.sort((a, b) => {
      const prio = (block) => ["operators", "data"].indexOf(block.category.name) - block.id.startsWith("data_");
      return prio(b) - prio(a);
    });

    // At the default block size (64) the blocks are as big as in the palette.
    previewScale = (getPreviewWorkspace().targetWorkspace.getFlyout().workspace_.scale * addon.settings.get("popup_scale")) / 64;
    previewWorkspaceGroup.setAttribute("transform", `scale(${previewScale})`);
    previewWidth = (window.innerWidth * addon.settings.get("popup_width")) / 100;
    previewMaxHeight = (window.innerHeight * addon.settings.get("popup_max_height")) / 100;

    popupContainer.style.width = previewWidth + "px";

    popupPosition = { x: mousePosition.x + 16, y: mousePosition.y - 8 };
    popupRoot.style.top = popupPosition.y + "px";
    popupRoot.style.left = popupPosition.x + "px";
    popupRoot.style.display = "";
    popupInput.value = "";
    popupInput.focus();
    updateInput();
  }

  function closePopup() {
    if (allowMenuClose) {
      popupPosition = null;
      popupRoot.style.display = "none";
      clearPreviews();
      blockTypes = null;
      querier.clearWorkspaceIndex();
    }
  }

  popupInput.addEventListener("input", updateInput);

  function updateInput() {
    /**
     * @typedef MenuItem
     * @property {BlockInstance} block
     * @property {(endOnly: boolean) => string} [autocompleteFactory]
     */
    /** @type {MenuItem[]} */
    const blockList = [];

    if (popupInput.value.trim().length === 0) {
      queryIllegalResult = null;
      if (blockTypes)
        for (const blockType of blockTypes) {
          blockList.push({
            block: blockType.createBlock(),
          });
        }
      limited = false;
    } else {
      // Get the list of blocks to display using the input content
      const queryResultObj = querier.queryWorkspace(popupInput.value);
      const queryResults = queryResultObj.results;
      queryIllegalResult = queryResultObj.illegalResult;
      limited = queryResultObj.limited;

      if (queryResults.length > PREVIEW_LIMIT) queryResults.length = PREVIEW_LIMIT;

      for (const queryResult of queryResults) {
        blockList.push({
          block: queryResult.createBlock(),
          autocompleteFactory: (endOnly) => queryResult.toText(endOnly),
        });
      }
    }

    clearPreviews();

    const maxSearchResults = addon.settings.get("popup_max_search");
    const maxVariants = addon.settings.get("popup_max_variants");
    const addedIds = [];
    for (const result of blockList) {
      if (queryPreviews.length >= maxSearchResults) break;
      const id = result.block.typeInfo.id;
      if (addedIds.filter((addedId) => addedId === id).length >= maxVariants) continue;
      queryPreviews.push({
        block: result.block,
        autocompleteFactory: result.autocompleteFactory ?? null,
        svgBackground: null,
      });
      addedIds.push(id);
    }

    while (drawnRows < queryPreviews.length && drawnHeight < previewMaxHeight) drawNextRow();
    updatePreviewSize();
    if (drawnRows < queryPreviews.length) drawFrame = requestAnimationFrame(drawLaterRows);

    popupInputContainer.dataset["error"] = "" + limited;

    selectedPreviewIdx = -1;
    updateSelection(0);
    updateCursor();
    updateScrollbar();
  }

  /** Draws the next result's block and its row. A block that can't be built is left out of the list. */
  function drawNextRow() {
    const preview = queryPreviews[drawnRows];
    let workspaceBlock;
    Blockly.Events.disable();
    try {
      workspaceBlock = preview.block.createWorkspaceForm(getPreviewWorkspace());
    } catch (e) {
      console.warn("Could not draw a result", e);
      queryPreviews.splice(drawnRows, 1);
      return;
    } finally {
      Blockly.Events.enable();
    }
    drawnRows++;

    const box = workspaceBlock.getSvgRoot().getBBox();
    const top = drawnHeight;
    const height = Math.round((box.height + ROW_PADDING * 2) * previewScale);
    workspaceBlock.moveBy(BLOCK_X - box.x, top / previewScale + ROW_PADDING - box.y);

    const svgBackground = popupPreviewRows.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "rect"));
    svgBackground.setAttribute("y", "" + top);
    svgBackground.setAttribute("height", "" + height);
    svgBackground.classList.add("sa-mcp-preview-block-bg");
    svgBackground.addEventListener("mousemove", () => {
      updateSelection(queryPreviews.indexOf(preview));
    });
    svgBackground.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      e.preventDefault();
      updateSelection(queryPreviews.indexOf(preview));
      allowMenuClose = !e.shiftKey;
      selectBlock();
      allowMenuClose = true;
      if (e.shiftKey) popupInput.focus();
      else closePopup();
    });
    preview.svgBackground = svgBackground;
    drawnHeight += height;
  }

  function drawLaterRows() {
    drawFrame = 0;
    const end = performance.now() + 8;
    while (drawnRows < queryPreviews.length && performance.now() < end) drawNextRow();
    updatePreviewSize();
    if (drawnRows < queryPreviews.length) drawFrame = requestAnimationFrame(drawLaterRows);
  }

  /** Draws every result up to `idx` now (keyboard selection can reach rows not drawn yet). */
  function drawRowsUpTo(idx) {
    if (drawnRows > idx) return;
    while (drawnRows <= idx && drawnRows < queryPreviews.length) drawNextRow();
    updatePreviewSize();
  }

  function updatePreviewSize() {
    const height = drawnHeight + 4;

    if (height < previewMinHeight) previewHeight = previewMinHeight;
    else if (height > previewMaxHeight) previewHeight = previewMaxHeight;
    else previewHeight = height;

    popupPreviewBlocks.setAttribute("height", `${height}px`);
    popupPreviewContainer.style.height = previewHeight + "px";
    popupPreviewScrollbarSVG.style.height = previewHeight + "px";
    popupPreviewScrollbarBackground.setAttribute("height", "" + previewHeight);
  }

  function updateSelection(newIdx) {
    if (selectedPreviewIdx === newIdx) return;

    if (newIdx >= 0) drawRowsUpTo(newIdx);

    const oldSelection = queryPreviews[selectedPreviewIdx];
    if (oldSelection && oldSelection.svgBackground) {
      oldSelection.svgBackground.classList.remove("sa-mcp-preview-block-bg-selection");
    }

    if (queryPreviews.length === 0 && queryIllegalResult) {
      popupInputSuggestion.value =
        popupInput.value + queryIllegalResult.toText(true).substring(popupInput.value.length);
      return;
    }

    const newSelection = queryPreviews[newIdx];
    if (newSelection && newSelection.autocompleteFactory && newSelection.svgBackground) {
      newSelection.svgBackground.classList.add("sa-mcp-preview-block-bg-selection");

      newSelection.svgBackground.scrollIntoView({
        block: "nearest",
        behavior: Math.abs(newIdx - selectedPreviewIdx) > 1 ? "smooth" : "auto",
      });

      popupInputSuggestion.value =
        popupInput.value + newSelection.autocompleteFactory(true).substring(popupInput.value.length);
    } else {
      popupInputSuggestion.value = "";
    }

    selectedPreviewIdx = newIdx;
  }

  // @ts-ignore
  document.addEventListener("selectionchange", updateCursor);

  function updateCursor() {
    popupInputSuggestion.scrollLeft = popupInput.scrollLeft;
  }

  popupPreviewContainer.addEventListener("scroll", updateScrollbar);

  function updateScrollbar() {
    const scrollTop = popupPreviewContainer.scrollTop;
    const scrollY = popupPreviewContainer.scrollHeight;

    if (scrollY <= previewHeight) {
      popupPreviewScrollbarSVG.style.display = "none";
      return;
    }

    const scrollbarHeight = (previewHeight / scrollY) * previewHeight;
    const scrollbarY = (scrollTop / scrollY) * previewHeight;

    // pm: whats the point of the scroll bar if it doesnt work?
    popupPreviewScrollbarSVG.style.display = "none";
    popupPreviewScrollbarHandle.setAttribute("height", "" + scrollbarHeight);
    popupPreviewScrollbarHandle.setAttribute("y", "" + scrollbarY);
  }

  function selectBlock() {
    const selectedPreview = queryPreviews[selectedPreviewIdx];
    if (!selectedPreview) return;

    const workspace = Blockly.getMainWorkspace();
    // This is mostly copied from https://github.com/scratchfoundation/scratch-blocks/blob/893c7e7ad5bfb416eaed75d9a1c93bdce84e36ab/core/scratch_blocks_utils.js#L171
    // Some bits were removed or changed to fit our needs.
    workspace.setResizesEnabled(false);

    let newBlock;
    Blockly.Events.disable();
    try {
      newBlock = selectedPreview.block.createWorkspaceForm();
      Blockly.scratchBlocksUtils.changeObscuredShadowIds(newBlock);

      var svgRootNew = newBlock.getSvgRoot();
      if (!svgRootNew) {
        throw new Error("newBlock is not rendered.");
      }

      let blockBounds = newBlock.svgPath_.getBoundingClientRect();
      let newBlockX = Math.floor((mousePosition.x - (blockBounds.left + blockBounds.right) / 2) / workspace.scale);
      let newBlockY = Math.floor((mousePosition.y - (blockBounds.top + blockBounds.bottom) / 2) / workspace.scale);
      newBlock.moveBy(newBlockX, newBlockY);
    } finally {
      Blockly.Events.enable();
    }
    if (Blockly.Events.isEnabled()) {
      Blockly.Events.fire(new Blockly.Events.BlockCreate(newBlock));
    }

    let fakeEvent = {
      clientX: mousePosition.x,
      clientY: mousePosition.y,
      type: "mousedown",
      stopPropagation: function () {},
      preventDefault: function () {},
      target: selectedPreview.svgBackground,
    };
    if (workspace.getGesture(fakeEvent)) {
      workspace.startDragWithFakeEvent(fakeEvent, newBlock);
    }
  }

  function acceptAutocomplete() {
    let factory;
    if (queryPreviews[selectedPreviewIdx]) factory = queryPreviews[selectedPreviewIdx].autocompleteFactory;
    else factory = () => popupInputSuggestion.value;
    if (popupInputSuggestion.value.length === 0 || !factory) return;
    popupInput.value = factory(false);
    // Move cursor to the end of the newly inserted text
    popupInput.selectionStart = popupInput.value.length + 1;
    updateInput();
  }

  popupInput.addEventListener("keydown", (e) => {
    switch (e.key) {
      case "Escape":
        // If there's something in the input, clear it
        if (popupInput.value.length > 0) {
          popupInput.value = "";
          updateInput();
        } else {
          // If not, close the menu
          closePopup();
        }
        e.stopPropagation();
        e.preventDefault();
        break;
      case "Tab":
        acceptAutocomplete();
        e.stopPropagation();
        e.preventDefault();
        break;
      case "Enter":
        selectBlock();
        closePopup();
        e.stopPropagation();
        e.preventDefault();
        break;
      case "ArrowDown":
        if (selectedPreviewIdx + 1 >= queryPreviews.length) updateSelection(0);
        else updateSelection(selectedPreviewIdx + 1);
        e.stopPropagation();
        e.preventDefault();
        break;
      case "ArrowUp":
        if (selectedPreviewIdx - 1 < 0) updateSelection(queryPreviews.length - 1);
        else updateSelection(selectedPreviewIdx - 1);
        e.stopPropagation();
        e.preventDefault();
        break;
    }
  });

  // pm: lets check other stuff before deciding we should close out (ie: scrolling with middle-click shouldnt close popup)
  // popupInput.addEventListener("focusout", closePopup);

  let closablePopup = true;
  popupInput.addEventListener("focusout", () => {
    if (closablePopup) {
      closePopup();
    }
  });

  popupContainer.addEventListener("mousedown", () => {
    popupInput.focus();
  });
  popupContainer.addEventListener("mousemove", () => {
    popupInput.focus();
  });

  popupContainer.addEventListener("mouseenter", () => {
    closablePopup = false;
    popupInput.focus();
  });
  popupContainer.addEventListener("mouseleave", () => {
    closablePopup = true;
    popupInput.focus();
  });

  // pm: whats the point of the scroll bar if it doesnt work?
  // popupPreviewScrollbarSVG.addEventListener("mousedown", () => {
  //   closablePopup = false;
  // });
  // popupPreviewScrollbarSVG.addEventListener("mouseup", () => {
  //   setTimeout(() => {
  //     closablePopup = true;
  //     popupInput.focus();
  //   }, 1);
  // });

  // Open on ctrl + space
  document.addEventListener("keydown", (e) => {
    if (e.key === " " && (e.ctrlKey || e.metaKey)) {
      openPopup();
      e.preventDefault();
      e.stopPropagation();
    }
  });

  // Open on mouse wheel button
  const _doWorkspaceClick_ = Blockly.Gesture.prototype.doWorkspaceClick_;
  Blockly.Gesture.prototype.doWorkspaceClick_ = function () {
    if (this.mostRecentEvent_.button === 1 || this.mostRecentEvent_.shiftKey) openPopup();
    mousePosition = { x: this.mostRecentEvent_.clientX, y: this.mostRecentEvent_.clientY };
    _doWorkspaceClick_.call(this);
  };

  // The popup should delete blocks dragged ontop of it
  const _isDeleteArea = Blockly.WorkspaceSvg.prototype.isDeleteArea;
  Blockly.WorkspaceSvg.prototype.isDeleteArea = function (e) {
    if (popupPosition) {
      if (
        e.clientX > popupPosition.x &&
        e.clientX < popupPosition.x + previewWidth &&
        e.clientY > popupPosition.y &&
        e.clientY < popupPosition.y + previewHeight
      ) {
        return Blockly.DELETE_AREA_TOOLBOX;
      }
    }
    return _isDeleteArea.call(this, e);
  };
}
