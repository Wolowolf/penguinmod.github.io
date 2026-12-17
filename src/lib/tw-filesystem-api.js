import { isApiAvailable, isTypeFilterAvailable } from './pm-mature-fs-available';

const available = isApiAvailable;

// pm: Some bad mobile devices block any file type (iOS), so these funcs should allow all files on mobile
const showSaveFilePicker = fileName => window.showSaveFilePicker({
    suggestedName: fileName,
    ...(!isTypeFilterAvailable() ? {} : {
        types: [
            {
                description: '2DC Project',
                accept: {
                    'application/x-2dc': '.2DC'
                }
            }
        ],
        excludeAcceptAllOption: true
    }),
});

const showOpenFilePicker = async () => {
    const [handle] = await window.showOpenFilePicker({
        multiple: false,
        ...(!isTypeFilterAvailable() ? {} : {
            types: [
                {
                    description: '2DC Project',
                    accept: {
                        'application/x-2dc': ['.2DC']
                    }
                }
            ]
        }),
    });
    return handle;
};

// The project title a file name gives: its name without ".2DC" (any letter case), at most 100 characters;
// '' for other names.
const getProjectTitleFromFilename = fileName => {
    if (!fileName) return '';
    const matches = fileName.match(/^(.*)\.2dc$/i);
    if (!matches) return '';
    return matches[1].substring(0, 100);
};

// pm-desktop: a project opened from Windows Explorer arrives by address, without a file handle. The desktop
// app hands its file name to the window that opened it (window.PMDesktop.openedFile) and writes there
// itself; this stands in for that file's handle, so Save writes back to it instead of asking for a place.
const desktopFileHandle = name => ({
    name,
    createWritable: async () => {
        const desktop = window.PMDesktop;
        const id = await desktop.openedFileBegin();
        return {
            write: data => desktop.openedFileWrite(id, data),
            close: () => desktop.openedFileEnd(id, true),
            abort: () => desktop.openedFileEnd(id, false)
        };
    }
});

export default {
    available,
    showOpenFilePicker,
    showSaveFilePicker,
    desktopFileHandle
};

export {getProjectTitleFromFilename};
