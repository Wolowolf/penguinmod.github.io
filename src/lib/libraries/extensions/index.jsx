/* eslint-disable max-len */
import React from 'react';
import {FormattedMessage} from 'react-intl';

// Every extension of the library, one entry each (which ones exist: the VM's extension-manager.js). The picture of
// an extension is images/<extensionId>.svg, .png or .avif (credits: images/README.md). Titles, categories, difficulty
// and internet use shown in the library: ../extension-texts.js, -categories.js, -difficulty.js, -network.js.
// Not listed: 'steamworks' (section 270: until the packager can export for Steam).
const extensions = [
    {
        name: (
            <FormattedMessage
                defaultMessage="Pen"
                description="Name for the 'Pen' extension"
                id="gui.extension.pen.name"
            />
        ),
        extensionId: 'pen',
        description: (
            <FormattedMessage
                defaultMessage="Draw with your sprites."
                description="Description for the 'Pen' extension"
                id="gui.extension.pen.description"
            />
        )
    },
    {
        name: 'Camera Sensing',
        extensionId: 'videoSensing',
        description: 'Sense motion and faces with the camera, and use its frames as images.'
    },
    {
        name: 'Stage Camera',
        extensionId: 'pmCamera',
        description: (
            <FormattedMessage
                defaultMessage="Allows the camera to move around anywhere on the stage."
                description="The description for the PenguinMod Camera extension."
                id="pm.extension.camera.description"
            />
        ),
        credits: 'DT-is-not-available'
    },
    {
        name: 'Files',
        extensionId: 'filesExpanded',
        extDeveloper: 'SharkPool',
        description: 'Blocks for reading, editing, & creating files & folders.'
    },
    {
        name: 'Zip',
        extensionId: 'cst1229zip',
        description: 'Create and edit .zip format files, including .sb3 files.',
        extDeveloper: 'CST1229'
    },
    {
        name: 'Sound Waves',
        extensionId: 'SPsoundWaves',
        description: 'Make sounds with oscillators!',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Motion Expansion',
        extensionId: 'pmMotionExpansion',
        description: 'More small motion blocks for movement or collision.',
        credits: 'NexusKitten'
    },
    {
        name: 'Events Expansion',
        extensionId: 'pmEventsExpansion',
        description: 'More events for sending & receiving information, notifing specific sprites or better control when things should happen.',
        credits: 'LilyMakesThings'
    },
    {
        name: 'Controls Expansion',
        extensionId: 'pmControlsExpansion',
        description: 'More control blocks for animations, complex systems or cleaner one-time use blocks.',
        credits: 'CubesterYT, CST1229, SharkPool'
    },
    {
        name: 'Sensing Expansion',
        extensionId: 'pmSensingExpansion',
        description: "More sensing blocks for specific use cases or interacting with the user's device.",
        credits: 'SharkPool-SP'
    },
    {
        name: 'Operators Expansion',
        extensionId: 'pmOperatorsExpansion',
        description: 'More operators like nand, nor, character code to character, reading multiple lined text line by line, etc.'
    },
    {
        name: 'My Blocks+',
        extensionId: 'SPmbpCST',
        description: 'Create private or global custom blocks with custom inputs, colors, and more!',
        extDeveloper: 'SharkPool, CST1229, 0znzw'
    },
    {
        name: 'Particle Engine',
        extensionId: 'SPpartEngine',
        description: 'Create powerful Particle Engines without Clones',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Tweening',
        extensionId: 'jgTween',
        credits: 'Arrow, GarboMuffin',
        description: 'Smoothly animating values using different easing functions and directions.'
    },
    {
        name: 'Tailgating',
        extensionId: 'jgTailgating',
        description: 'Have sprites & clones follow behind other sprites & clones by an offset, like RPG party members.'
    },
    {
        name: 'Tilemaps',
        extensionId: 'pmTilemap',
        description: 'Big tile worlds drawn by the graphics card.'
    },
    {
        name: 'Rays',
        extensionId: 'pmRays',
        description: 'Find what a line hits.'
    },
    {
        name: 'Input Map',
        extensionId: 'pmInputMap',
        description: 'Name actions and bind keys, buttons and touch.'
    },
    {
        name: 'Animation',
        extensionId: 'pmAnimation',
        description: 'Play costume animations like game engines.'
    },
    {
        name: 'Sprite Tree',
        extensionId: 'pmSpriteTree',
        description: 'Child sprites follow their parent.'
    },
    {
        name: 'Pathfinding',
        extensionId: 'pmPathfinding',
        description: 'Find the shortest way around walls.'
    },
    {
        name: 'Clones+',
        extensionId: 'lmsclonesplus',
        description: "Expansion of Scratch's clone features.",
        extDeveloper: 'LilyMakesThings'
    },
    {
        name: 'Turbo Skins',
        extensionId: 'SPturboSkins',
        description: 'Display sprites with various images or costumes and control their hitboxes',
        extraLabels: [
            {
                name: "Inspired by",
                value: "\"Skins\" by LilyMakesThings"
            }
        ],
        credits: 'SharkPool'
    },
    {
        name: 'SharkPool\'s Temporary Variables',
        extensionId: 'SPtempVars',
        description: 'Create temporary runtime, threaded, sprite & scoped variables.'
    },
    {
        name: '3D Math',
        extensionId: 'obviousAlexCMath3d',
        description: 'A handful of utilities for making your own sprite-based 3D engine.',
        extDeveloper: 'pinksheep2917'
    },
    {
        name: 'Random Utilities',
        extensionId: 'randomutils',
        description: 'Many blocks related to generating random values, including seed-based number generation, random strings, colors and Perlin noise.',
        extDeveloper: 'G1nX'
    },
    {
        name: 'Prism',
        extensionId: 'jgPrism',
        description: 'Stage screenshots, data URLs of costumes and images, and array buffer conversion.'
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="Labels"
                description="Name of Proto extension"
                id="jwProto.jwProtoExtension.name"
            />
        ),
        extensionId: 'jwProto',
        description: (
            <FormattedMessage
                // change this back if you update the extension to have more things
                defaultMessage="Labelling and Placeholders."
                description="Description of Proto extension"
                id="jwProto.jwProtoExtension.description"
            />
        )
    },
    {
        name: 'Clipping and Blending',
        extensionId: 'xeltallivclipblend',
        description: 'Clipping outside of a specified rectangular area and additive color blending.',
        extDeveloper: 'Vadik1'
    },
    {
        name: 'Mouse Cursor',
        extensionId: 'MouseCursor',
        description: (
            <FormattedMessage
                defaultMessage="A extension to change what the mouse cursor looks like on the stage, or lock it in the stage."
                description="Scratch utilities"
                id="gui.extension.MouseCursor.description"
            />
        ),
        extDeveloper: 'GarboMuffin'
    },
    {
        name: 'Iris Text',
        extensionId: 'g1nxIrisText',
        description: 'A heavily-expanded text engine loosely based on Animated Text! Adds support for rich text, per-character control, and more!',
        extDeveloper: 'Gen1xLol'
    },
    {
        name: 'Boxed Physics',
        extensionId: 'P7BoxPhys',
        description: 'Implements the Box2D physics engine into PenguinMod, adding joints, springs, etc. This is different from TurboWarp\'s implementation.',
        extDeveloper: 'pooiod7'
    },
    {
        name: 'Lighting',
        extensionId: 'g1nxLighting',
        description: 'A fast, powerful and easy-to-use lighting engine powered by WebGL!',
        extDeveloper: 'Gen1xLol'
    },
    {
        name: 'Beat Sync',
        extensionId: 'beatSync',
        description: 'An extension designed to let you sync anything in your project to a musical beat, with incredible precision.',
        extDeveloper: 'Gen1xLol'
    },
    {
        name: 'Extra Timers',
        extensionId: 'steve0greatnesstimers',
        description: 'Allows for the creation and management of additional timer blocks.',
        extDeveloper: 'Steve0Greatness'
    },
    {
        name: 'Dictation',
        extensionId: 'pooiod7Dictation',
        description: 'Convert your voice into text. (not supported in all browsers)',
        extDeveloper: 'pooiod7'
    },
    {
        name: 'Text To Speech',
        extensionId: 'pmTextToSpeech',
        description: 'Offline voices made on this computer: Pocket TTS and Supertonic 3 in blocks, plus Loudkit for speech sounds, with voice cloning, speed and pitch.',
        extDeveloper: 'Wolowolf'
    },
    {
        name: 'WebRTC',
        extensionId: 'webrtc',
        description: 'A barebones WebRTC implementation.',
        extDeveloper: 'MikeDev101'
    },
    {
        name: 'Number Utilities',
        extensionId: 'numberUtilities',
        description: 'Adds blocks for number formatting and manipulation.',
        extDeveloper: 'cicerorph'
    },
    {
        name: 'Big Decimal',
        extensionId: 'qxsckbignumber',
        description: 'High precision operations. (Support decimals)',
        extDeveloper: 'qxsck'
    },
    {
        name: 'Notifications',
        extensionId: 'toastnotifs',
        description: 'Customizable toast pop-ups inside the game, and notifications of the operating system.',
        extDeveloper: 'cicerorph'
    },
    {
        name: 'Translation Keys',
        extensionId: 'embintranslation',
        description: 'Use translation keys in your projects for multi-language support',
        extDeveloper: 'embinmc'
    },
    {
        name: 'Device Motion',
        extensionId: 'gaimeriDeviceMotionExtension',
        description: 'Use Device Motion API to get rotation or movement of the device. Works best on mobile devices.',
        extDeveloper: 'gaimerI'
    },
    {
        name: 'Google Sign-in',
        extensionId: 'googleAuth',
        description: 'Let players log in with Google through your own Google client. Gets name, picture, ID and (if you ask) email; shows your privacy policy first.',
        extDeveloper: 'ikelene'
    },
    {
        name: 'Cryptography',
        extensionId: 'gaimeriCryptoExtension',
        description: 'Hash, encrypt and verify values using various algorithms. Actual security not guaranteed',
        extDeveloper: 'gaimerI'
    },
    {
        name: 'MIDI Controller',
        extensionId: 'midi',
        description: 'Use a MIDI keyboard to interact with projects!',
        extDeveloper: 'FloppyDisk-OSC'
    },
    {
        name: 'Runtime Options',
        extensionId: 'runtimeoptions',
        description: 'Get and modify turbo mode, framerate, interpolation, clone limit, stage size, and more.',
        extDeveloper: 'GarboMuffin'
    },
    {
        name: 'Local Storage',
        extensionId: 'localstorage',
        description: 'Store data persistently. Like cookies, but better.',
        extDeveloper: 'infernostars, GarboMuffin'
    },
    {
        name: 'Bitwise',
        extensionId: 'Bitwise',
        description: 'Blocks that operate on the binary representation of numbers in computers.',
        extDeveloper: 'TrueFantom'
    },
    {
        name: 'Video',
        extensionId: 'lmsVideo',
        description: 'Play videos from URLs.',
        extDeveloper: 'LilyMakesThings, SharkPool, Fath11'
    },
    {
        name: 'Clipboard',
        extensionId: 'clipboard',
        description: 'Read and write from the system clipboard.',
        extDeveloper: 'tomyo-code, AdamMady, NamelessCat'
    },
    {
        name: 'Pen Plus V7',
        extensionId: 'penP',
        description: 'Advanced rendering capabilities.',
        extDeveloper: 'ObviousAlexC, Pen-Group'
    },
    {
        name: 'Simple 3D',
        extensionId: 'xeltallivSimple3D',
        description: 'Make GPU accelerated 3D projects easily.',
        extDeveloper: 'Vadik1'
    },
    {
        name: 'Sensing Plus',
        extensionId: 'obviousalexsensing',
        description: 'An extension to the sensing category.',
        extDeveloper: 'ObviousAlexC'
    },
    {
        name: 'Looks Plus',
        extensionId: 'lmsLooksPlus',
        description: 'Expands upon the looks category, allowing you to show/hide, get costume data and edit SVG skins on sprites.',
        extDeveloper: 'LilyMakesThings'
    },
    {
        name: 'Mobile Keyboard',
        extensionId: 'mobilekeyboard0419',
        description: 'Show the keyboard on mobile devices and get the users input without showing any input modal.',
        extDeveloper: 'veggiecan0419'
    },
    {
        name: 'Window Controls',
        extensionId: 'cubesterWindowControls',
        description: 'Move, resize, rename the window, enter fullscreen, get screen size, and more.',
        extDeveloper: 'CubesterYT'
    },
    {
        name: 'Device Info',
        extensionId: 'navigatorinfo',
        description: 'Details about the user\'s device and preferences, its battery, and keeping the screen awake.',
        extDeveloper: 'GarboMuffin, D-ScratchNinja'
    },
    {
        name: 'Color Picker',
        extensionId: 'shovelColorPicker',
        description: 'Access your system\'s color picker.',
        extDeveloper: 'TheShovel'
    },
    {
        name: 'Encoding',
        extensionId: 'Encoding',
        description: 'Encode and decode text as base 64, URLs, HTML-safe text or numbers for cloud variables, compress text or byte lists, and convert numbers between bases.',
        extDeveloper: '-SIPC-, GarboMuffin, clay-rip, TheShovel, TrueFantom'
    },
    {
        name: 'Sound Expanded',
        extensionId: 'lmsSoundExpanded',
        description: 'Adds more sound-related blocks.',
        extDeveloper: 'LilyMakesThings'
    },
    {
        name: 'CloudLink V4',
        extensionId: 'cloudlink',
        description: 'A powerful WebSocket extension for Scratch.',
        extDeveloper: 'MikeDEV'
    },
    {
        name: 'Network',
        extensionId: 'truefantomnetwork',
        description: 'Various blocks for interacting with the network.',
        extDeveloper: 'TrueFantom, RedMan13'
    },
    {
        name: 'ShovelUtils',
        extensionId: 'ShovelUtils',
        description: 'A bunch of miscellaneous blocks.',
        extDeveloper: 'TheShovel, Mio'
    },
    {
        name: 'Font Manager',
        extensionId: 'SPASfontManager',
        description: 'Add, delete, and manage fonts.',
        extDeveloper: 'SharkPool, Mio'
    },
    {
        name: 'Canvas Effects',
        extensionId: 'theshovelcanvaseffects',
        description: 'Apply visual effects to the entire stage.',
        extDeveloper: 'TheShovel, SharkPool'
    },
    {
        name: 'Graphics 2D',
        extensionId: 'nonameawagraph',
        description: 'Blocks to compute lengths, angles, and areas in two dimensions.',
        extDeveloper: 'NOname-awa'
    },
    {
        name: 'WebSocket',
        extensionId: 'gsaWebsocket',
        description: 'Manually connect to WebSocket servers.',
        extDeveloper: 'RedMan13'
    },
    {
        name: 'Sharktilities',
        extensionId: 'SharkPoolSharktilities',
        description: 'Various utility blocks for various operations',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Hyper Sense',
        extensionId: 'HyperSense2SP',
        description: 'New Sensing Blocks',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Popup Phoenix',
        extensionId: 'SPpopups',
        description: 'Create and design custom Popups! A remaster of \'Better Input\'',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Recording',
        extensionId: 'SPrecording2',
        description: 'Blocks for Recording your Microphone while your Project runs',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Variables and Lists',
        extensionId: 'DICandSPmonitorsPlus',
        description: 'Variable and List blocks by name, and new Variable Monitors',
        extDeveloper: 'SharkPool, DogeIsCut, qxsck, LilyMakesThings'
    },
    {
        name: 'Gamepad Expanded',
        extensionId: 'Gamepad',
        description: 'Expansion of Garbomuffin\'s Gamepad Extension',
        extDeveloper: 'DNin01, Meehdrescher'
    },
    {
        name: 'Geolocation',
        extensionId: 'SPgeolocation',
        description: 'Get users\' Location and calculate Real-World Distances',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Color Master',
        extensionId: 'SPcolorMaster',
        description: 'Color Utility and Conversion Blocks',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'QR Codes',
        extensionId: 'SPqrCodes',
        description: 'Create and Read QR Codes on the Client',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Layer Control',
        extensionId: 'SPlayering',
        description: 'Relayer Pen, Video Camera, Backdrops, Sprites and more',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Time Calculation',
        extensionId: 'SPtimeCalc',
        description: 'Blocks for calculating Time differences',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Extra Controls',
        extensionId: 'SPadvControl',
        description: 'New Advanced Control Blocks',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'GIF Manager',
        extensionId: 'SPgifManager',
        description: 'Create GIF Files',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Scenes',
        extensionId: 'SPscenes',
        description: 'Create Scenes (savestates), like Unity, in your Project',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'Pen Papers',
        extensionId: 'SPpenPapers',
        description: 'Create Multiple Pen Layers! Inspired by ObviousAlex',
        extDeveloper: 'SharkPool'
    },
    {
        name: 'MIDI Tools',
        extensionId: 'ObscurasMIDITools',
        description: 'Utilities For Making Midi Notes Into Functions',
        extDeveloper: 'ObscuraPH'
    }
];

const files = require.context('./images', false, /\.(svg|png|avif)$/);
const pictures = {};
for (const file of files.keys()) {
    const picture = files(file);
    pictures[file.replace(/^\.\/|\.\w+$/g, '')] = picture.default || picture;
}

export default extensions.map(extension => ({
    ...extension,
    iconURL: pictures[extension.extensionId],
    featured: true
}));
