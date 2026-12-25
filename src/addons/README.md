# Addons

Addons and translations are from the [Scratch Addons browser extension](https://scratchaddons.com/). Feature requests should be sent [upstream](https://github.com/ScratchAddons/ScratchAddons/issues), but bug reports should be opened here first incase it's a bug caused by PenguinMod.

We apply some patches on top of the original source files. These patches are maintained in https://github.com/TurboWarp/addons.

entry.js exports a function that begins running addons.

Directory structure:

 - addons - the addons
 - addons-l10n - addon translations used at runtime
 - addons-l10n-settings - addon translations used by the settings page
 - libraries - libraries used by addons
 - generated - additional generated files
 - settings - the settings page and its translations
