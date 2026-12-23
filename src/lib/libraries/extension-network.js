// Which extensions of the library use the internet, shown as a coloured wi-fi symbol on their picture
// (between the favorite star and the difficulty number). Checked in each extension's code (Session 84):
// - 'required' (red): does nothing useful without the internet (online services, servers, web pages);
// - 'partial' (orange): some blocks or parts need the internet, the others work without it;
// - 'optional' (green): works fully without the internet; web addresses are only one thing its
//   inputs accept (data: addresses and the app's example files work too).
// Not counted: documentation links and the example files (static/example-files), which ship with the app.
// Keys: extension IDs. No entry: no internet use, no symbol.
const networkByKey = {
    // red: needs the internet
    'cloudlink': 'required',
    'gsaWebsocket': 'required',
    'webrtc': 'required',
    'googleAuth': 'required',
    // orange: partly needs the internet
    'penP': 'partial', // custom shader editor is a web page
    'truefantomnetwork': 'partial', // web requests; connection info works offline
    'jgPrism': 'partial', // data URL of an image at a web address goes through a web proxy
    'SPgeolocation': 'partial', // location and IP lookups; distance works offline
    'steamworks': 'partial', // opens web pages in the Steam overlay
    // green: can use the internet, works without it
    'pen': 'optional',
    'SPgifManager': 'optional',
    'SPturboSkins': 'optional',
    'SPpartEngine': 'optional',
    'xeltallivSimple3D': 'optional',
    'ObscurasMIDITools': 'optional',
    'lmsVideo': 'optional',
    'g1nxIrisText': 'optional',
    'SPASfontManager': 'optional',
    'toastnotifs': 'optional',
    'filesExpanded': 'optional',
    'cst1229zip': 'optional',
    'DICandSPmonitorsPlus': 'optional',
    'ShovelUtils': 'optional',
    'SPqrCodes': 'optional'
};

export const networkOf = extensionId => networkByKey[extensionId] || null;
