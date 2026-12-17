export default async function ({ addon, msg }) {
  const ScratchBlocks = await addon.tab.traps.getBlockly();

  const KEY_NAMES = addon.tab.traps.vm.runtime.ioDevices.keyboard.constructor.KEY_NAMES;
  const extraKeys = KEY_NAMES.filter((name) => !["space", "up arrow", "down arrow", "left arrow", "right arrow", "enter"].includes(name));
  let defaultKeys = null;
  function appendKeys(keys) {
    if (!defaultKeys) {
      defaultKeys = [...keys];
    }
    keys.push(
      ...[
        ["-", "-"],
        [",", ","],
        [".", "."],
      ]
    );
    keys.splice(5, 0, [msg("enter-key"), "enter"]);
    // Desktop fork (section 469): the engine keyboard's own key names (shift sides, alt, tab, f1-f12, ...)
    keys.push(...extraKeys.map((name) => [name, name]));
    return keys;
  }

  // Desktop fork (section 462): "key pressed?" is the only built-in block with a key menu
  for (const opcode of ["sensing_keyoptions"]) {
    const block = ScratchBlocks.Blocks[opcode];
    const originalInit = block.init;
    block.init = function (...args) {
      const originalJsonInit = this.jsonInit;
      this.jsonInit = function (obj) {
        appendKeys(obj.args0[0].options);
        return originalJsonInit.call(this, obj);
      };
      return originalInit.call(this, ...args);
    };
  }

  const updateExistingBlocks = () => {
    const workspace = Blockly.getMainWorkspace();
    const flyout = workspace && workspace.getFlyout();
    if (workspace && flyout) {
      const allBlocks = [...workspace.getAllBlocks(), ...flyout.getWorkspace().getAllBlocks()];
      for (const block of allBlocks) {
        if (block.type !== "sensing_keyoptions") {
          continue;
        }
        const input = block.inputList[0];
        if (!input) {
          continue;
        }
        const field = input.fieldRow.find((i) => i && Array.isArray(i.menuGenerator_));
        if (!field) {
          continue;
        }
        field.menuGenerator_ = appendKeys(defaultKeys ? [...defaultKeys] : field.menuGenerator_);
      }
    }
  };

  updateExistingBlocks();
}
