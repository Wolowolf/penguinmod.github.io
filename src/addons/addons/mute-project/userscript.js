import { setup, isMuted, onVolumeChanged, setMuted } from "./volume.js";

import muteIcon from "../../../components/sprite-selector-item/icon--speaker-muted.svg";
import styles from "../../../components/controls/controls.css";

export default async function ({ addon }) {
  const vm = addon.tab.traps.vm;
  setup(vm);

  const icon = document.createElement("img");
  icon.src = muteIcon;
  icon.alt = "Project muted";
  icon.title = icon.alt;
  icon.draggable = false;
  icon.className = styles.projectMuteIcon;
  addon.tab.displayNoneWhileDisabled(icon);

  const updateIcon = () => {
    icon.style.display = addon.self.disabled || !isMuted() ? "none" : "";
  };
  onVolumeChanged(updateIcon);
  updateIcon();

  const clickMuteButton = (e) => {
    if (!addon.self.disabled && (e.ctrlKey || e.metaKey)) {
      e.cancelBubble = true;
      e.preventDefault();
      setMuted(!isMuted());
    }
  };

  addon.self.addEventListener("disabled", () => {
    if (isMuted()) {
      setMuted(false);
    }
  });

  while (true) {
    const button = await addon.tab.waitForElement("[class^='green-flag_green-flag']", {
      markAsSeen: true,
      reduxEvents: ["fontsLoaded/SET_FONTS_LOADED", "scratch-gui/locales/SELECT_LOCALE"],
    });
    addon.tab.appendToSharedSpace({ space: "afterStopButton", element: icon, order: 0 });
    button.addEventListener("click", clickMuteButton);
    button.addEventListener("contextmenu", clickMuteButton);
  }
}
