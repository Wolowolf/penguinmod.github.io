// The topic categories of the extension library, in the order the list shows them (most useful for a
// beginner making games first). Each extension is listed once, by its ID.
// Inside a category the list follows the order below: the most used first, extensions that work together
// next to each other. An extension with no entry gets no topic tag.
export const categories = [
    { tag: 'cat_expansions', label: 'Block Expansions' },
    { tag: 'cat_sprites', label: 'Sprites | Physics' },
    { tag: 'cat_effects', label: 'Animation | Effects' },
    { tag: 'cat_pen', label: 'Pen | Colors' },
    { tag: 'cat_camera', label: 'Camera | Screen | Device' },
    { tag: 'cat_input', label: 'Input | Controls' },
    { tag: 'cat_sound', label: 'Sound | Video' },
    { tag: 'cat_text', label: 'Text | Popups' },
    { tag: 'cat_storage', label: 'Saving | Files' },
    { tag: 'cat_math', label: 'Math | Time | 3D' },
    { tag: 'cat_network', label: 'Online | Encoding' }
];

const keysByTag = {
    // more blocks for the built-in categories, in the editor's category order (Variables, My Blocks
    // included), then a mixed collection of small extras for several of them
    cat_expansions: [
        'pmMotionExpansion',
        'lmsLooksPlus',
        'pmEventsExpansion',
        'pmControlsExpansion',
        'SPadvControl',
        'pmSensingExpansion',
        'HyperSense2SP',
        'pmOperatorsExpansion',
        'DICandSPmonitorsPlus',
        'SPtempVars',
        'SPmbpCST',
        'jwProto',
        'SharkPoolSharktilities'
    ],
    // clones, sprites that follow or group with others, tile maps, then touching and physics
    cat_sprites: [
        'lmsclonesplus',
        'pmSpriteTree',
        'jgTailgating',
        'pmTilemap',
        'pmRays',
        'pmPathfinding',
        'P7BoxPhys'
    ],
    // moving and animating sprites, then how sprites and the stage look
    cat_effects: [
        'pmAnimation',
        'jgTween',
        'SPgifManager',
        'SPpartEngine',
        'SPturboSkins',
        'xeltallivclipblend',
        'theshovelcanvaseffects',
        'g1nxLighting'
    ],
    cat_pen: [
        'pen',
        'SPpenPapers',
        'SPlayering',
        'penP',
        'SPcolorMaster',
        'shovelColorPicker'
    ],
    // the game camera, the stage size and frame rate, the app window, and the device it runs on
    cat_camera: [
        'pmCamera',
        'runtimeoptions',
        'cubesterWindowControls',
        'navigatorinfo',
        'SPgeolocation'
    ],
    cat_input: [
        'pmInputMap',
        'Gamepad',
        'MouseCursor',
        'obviousalexsensing',
        'gaimeriDeviceMotionExtension',
        'mobilekeyboard0419',
        'midi'
    ],
    // sound, music and speech, then video and the camera
    cat_sound: [
        'lmsSoundExpanded',
        'SPsoundWaves',
        'beatSync',
        'ObscurasMIDITools',
        'SPrecording2',
        'pmTextToSpeech',
        'pooiod7Dictation',
        'lmsVideo',
        'videoSensing'
    ],
    // working with text, text shown on the stage, popups, and copied or pasted text
    cat_text: [
        'g1nxIrisText',
        'SPASfontManager',
        'embintranslation',
        'SPpopups',
        'toastnotifs',
        'clipboard'
    ],
    // saving progress, save states (scenes), files, imported assets and image data
    cat_storage: [
        'localstorage',
        'SPscenes',
        'filesExpanded',
        'cst1229zip',
        'ShovelUtils',
        'jgPrism'
    ],
    // numbers, then time, then 3D (vectors and 3D rendering)
    cat_math: [
        'randomutils',
        'numberUtilities',
        'nonameawagraph',
        'qxsckbignumber',
        'Bitwise',
        'steve0greatnesstimers',
        'SPtimeCalc',
        'obviousAlexCMath3d',
        'xeltallivSimple3D'
    ],
    // connections, web requests and online accounts, then encoding and encryption for sending data
    cat_network: [
        'truefantomnetwork',
        'cloudlink',
        'gsaWebsocket',
        'webrtc',
        'googleAuth',
        'steamworks',
        'Encoding',
        'gaimeriCryptoExtension',
        'SPqrCodes'
    ]
};

const tagByKey = {};
const positionByKey = {};
for (const tag of Object.keys(keysByTag)) {
    keysByTag[tag].forEach((key, position) => {
        tagByKey[key] = tag;
        positionByKey[key] = position;
    });
}

export const categoryTagOf = extensionId => tagByKey[extensionId] || null;

// the place inside its category (extensions without a category: after the others)
export const categoryPositionOf = extensionId => {
    const position = positionByKey[extensionId];
    return typeof position === 'number' ? position : Infinity;
};
