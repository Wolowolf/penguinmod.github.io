// Based on Reshape Tool Tweaks by SharkPool: the size of the reshape tool's handles; the editor draws them
export default async function({ addon }) {
  if (typeof scaffolding !== "undefined") return;

  function patchPaper() {
    const drawSelected = paper.Path.prototype._drawSelected;
    paper.Path.prototype._drawSelected = function(...args) {
      const editorSize = paper.settings.handleSize;
      // 0: no handles are shown (every tool but reshape)
      if (editorSize === 0) return drawSelected.apply(this, args);
      paper.settings.handleSize = Math.min(20, Math.max(5, addon.settings.get("handleSize")));
      try {
        return drawSelected.apply(this, args);
      } finally {
        paper.settings.handleSize = editorSize;
      }
    };
  }

  // patch once Paper is available
  let patched = false;
  const unsubscribe = ReduxStore.subscribe(() => {
    if (typeof paper === "object") queueMicrotask(() => {
      if (patched) return;
      patched = true;
      patchPaper();
      unsubscribe();
    });
  });
}
