# Example files

The default files of extension blocks ("add font from URL", "open zip from URL" and so on). The app serves them itself at
`https://studio.penguinmod.com/example-files/<name>` (the VM's `src/util/example-file.js` makes that address), so they
need no internet; the packager puts the ones a game uses into the game.

- `picture.png`, `sound.mp3`, `video.webm`, `archive.zip`: made for this app, public domain (CC0).
- `font.woff2`: Lobster, Copyright 2010 The Lobster Project Authors, SIL Open Font License 1.1 (`font-license.txt`).
- `Simple3D-template.sb3`: "Simple3D template" from the TurboWarp extension samples, by Xeltalliv, CC BY 4.0
  (https://creativecommons.org/licenses/by/4.0/); changed: the list of extension addresses in it was removed.
