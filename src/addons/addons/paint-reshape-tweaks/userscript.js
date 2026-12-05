// Based on Reshape Tool Tweaks by SharkPool: the size of the reshape tool's handles. scratch-paint's
// reshape tool draws them at paper.settings.pmReshapeHandleSize and makes their click area match.
export default async function({ addon }) {
  if (typeof scaffolding !== "undefined") return;

  function apply() {
    paper.settings.pmReshapeHandleSize = Math.min(20, Math.max(5, addon.settings.get("handleSize")));
    // not 0: the reshape tool is showing handles now
    if (paper.settings.handleSize) paper.settings.handleSize = paper.settings.pmReshapeHandleSize;
  }

  addon.settings.addEventListener("change", () => {
    if (typeof paper === "object") apply();
  });
  if (typeof paper === "object") {
    apply();
    return;
  }
  // wait until Paper is available
  const unsubscribe = ReduxStore.subscribe(() => {
    if (typeof paper !== "object") return;
    unsubscribe();
    apply();
  });
}
