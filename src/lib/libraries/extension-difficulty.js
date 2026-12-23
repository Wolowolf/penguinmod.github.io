// How easy each extension of the library is to use and understand, shown as a coloured number on its
// picture: 1 a few plain blocks that work at once, 2 more blocks or one new idea, 3 needs some
// understanding (data formats, physics, services, many blocks), 4 advanced (3D, shaders, networking,
// JavaScript, encryption). Keys: extension IDs. No entry: no badge.
const difficultyByKey = {
    // Block Expansions
    'pmMotionExpansion': 1,
    'lmsLooksPlus': 2,
    'pmEventsExpansion': 2,
    'pmControlsExpansion': 2,
    'SPadvControl': 3,
    'pmSensingExpansion': 1,
    'obviousalexsensing': 2,
    'HyperSense2SP': 2,
    'pmOperatorsExpansion': 2,
    // Sprites / Clones
    'lmsclonesplus': 2,
    'pmSpriteTree': 1,
    'jgTailgating': 2,
    'pmTilemap': 2,
    'pmRays': 2,
    'pmInputMap': 1,
    'pmPathfinding': 2,
    // Costumes / Effects
    'SPgifManager': 2,
    'SPturboSkins': 2,
    'theshovelcanvaseffects': 1,
    'g1nxLighting': 3,
    'xeltallivclipblend': 3,
    // Animation / Particles
    'pmAnimation': 1,
    'jgTween': 2,
    'SPpartEngine': 3,
    // Pen / Drawing / Colors
    'pen': 1,
    'penP': 4,
    'SPlayering': 2,
    'SPpenPapers': 2,
    'SPcolorMaster': 2,
    'shovelColorPicker': 1,
    // Camera / Screen
    'pmCamera': 2,
    'cubesterWindowControls': 1,
    // Physics / Collisions
    'P7BoxPhys': 4,
    // 3D
    'xeltallivSimple3D': 4,
    'obviousAlexCMath3d': 4,
    // Input / Controls
    'Gamepad': 2,
    'MouseCursor': 1,
    'mobilekeyboard0419': 2,
    'gaimeriDeviceMotionExtension': 2,
    'midi': 3,
    // Sound / Speech
    'lmsSoundExpanded': 2,
    'SPsoundWaves': 2,
    'beatSync': 3,
    'ObscurasMIDITools': 4,
    'SPrecording2': 2,
    'pmTextToSpeech': 1,
    'pooiod7Dictation': 1,
    // Video / Webcam
    'lmsVideo': 2,
    'videoSensing': 2,
    // Text Display / Popups
    'g1nxIrisText': 3,
    'SPASfontManager': 2,
    'SPpopups': 3,
    'toastnotifs': 2,
    // Pause / Scenes / Runtime
    'SPscenes': 3,
    'runtimeoptions': 2,
    // Saving / Files
    'localstorage': 1,
    'filesExpanded': 2,
    'cst1229zip': 3,
    // Variables / Lists / Data
    'DICandSPmonitorsPlus': 3,
    'SPtempVars': 2,
    // Math / Numbers / Random
    'randomutils': 2,
    'numberUtilities': 1,
    'nonameawagraph': 2,
    'qxsckbignumber': 2,
    'Bitwise': 3,
    // Time / Timers
    'steve0greatnesstimers': 1,
    'SPtimeCalc': 2,
    // Text / Strings
    'embintranslation': 2,
    // Utility Collections
    'ShovelUtils': 2,
    'SharkPoolSharktilities': 3,
    'jgPrism': 2,
    // Multiplayer / Web Requests
    'cloudlink': 4,
    'gsaWebsocket': 4,
    'webrtc': 4,
    'truefantomnetwork': 3,
    // Web Services / Accounts
    'steamworks': 3,
    'googleAuth': 3,
    'SPgeolocation': 2,
    // Browser / Device
    'clipboard': 1,
    'navigatorinfo': 1,
    // Encoding / Security
    'Encoding': 2,
    'SPqrCodes': 1,
    'gaimeriCryptoExtension': 3,
    // Custom Blocks / Programming
    'SPmbpCST': 3,
    'jwProto': 3
};

export const difficultyOf = extensionId => difficultyByKey[extensionId] || null;
