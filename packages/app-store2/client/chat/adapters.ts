import type {
    AudioPlayerAdapter,
    AudioRecorderAdapter,
    ClipboardAdapter,
    DocumentPickerAdapter,
    EmojiSourceAdapter,
    FileSystemAdapter,
    ImagePickerAdapter,
    LocalFile,
    MatrixAdapters,
    ShareAdapter,
} from 'react-native-matrix';

/**
 * The platform adapters of the browser: every capability the library asks the host for, answered with the web
 * platform. A capability the browser lacks is left out, so the library hides its control rather than failing.
 */

/** Opens the file dialog and resolves the chosen file, or null when it is dismissed. */
function chooseFile(accept?: string, capture?: 'environment'): Promise<File | null> {
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        if (accept) input.accept = accept;
        if (capture) input.setAttribute('capture', capture);
        input.onchange = () => resolve(input.files?.[0] ?? null);
        input.oncancel = () => resolve(null);
        input.click();
    });
}

const imageSize = (url: string) =>
    new Promise<{width?: number; height?: number}>((resolve) => {
        const image = new Image();
        image.onload = () => resolve({width: image.naturalWidth, height: image.naturalHeight});
        image.onerror = () => resolve({});
        image.src = url;
    });

async function toLocalFile(file: File | null, measure = false): Promise<LocalFile | null> {
    if (!file) return null;
    const uri = URL.createObjectURL(file);
    return {
        uri,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        ...(measure ? await imageSize(uri) : {}),
    };
}

const imagePicker: ImagePickerAdapter = {
    pickFromLibrary: async () => toLocalFile(await chooseFile('image/*'), true),
    takePhoto: async () => toLocalFile(await chooseFile('image/*', 'environment'), true),
};

const documentPicker: DocumentPickerAdapter = {
    pick: async (mimeTypes) => toLocalFile(await chooseFile(mimeTypes?.join(','))),
};

const clipboard: ClipboardAdapter = {
    setString: (value) => navigator.clipboard.writeText(value),
};

const share: ShareAdapter = {
    async share({message, url, title}) {
        await navigator.share({
            ...(title ? {title} : {}),
            ...(message ? {text: message} : {}),
            ...(url ? {url} : {}),
        });
    },
};

let recorder: MediaRecorder | null = null;
let chunks: Blob[] = [];
let startedAt = 0;

const stopTracks = (r: MediaRecorder) => r.stream.getTracks().forEach((track) => track.stop());

const audioRecorder: AudioRecorderAdapter = {
    async start() {
        const stream = await navigator.mediaDevices.getUserMedia({audio: true});
        chunks = [];
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => chunks.push(e.data);
        startedAt = Date.now();
        recorder.start();
    },
    stop() {
        const active = recorder;
        if (!active) return Promise.resolve(null);
        return new Promise((resolve) => {
            active.onstop = () => {
                stopTracks(active);
                recorder = null;
                if (!chunks.length) return resolve(null);
                const mimeType = active.mimeType || 'audio/webm';
                const blob = new Blob(chunks, {type: mimeType});
                resolve({
                    uri: URL.createObjectURL(blob),
                    name: `voice-${Date.now()}.${mimeType.includes('mp4') ? 'm4a' : 'webm'}`,
                    mimeType,
                    size: blob.size,
                    durationMs: Date.now() - startedAt,
                });
            };
            active.stop();
        });
    },
    async cancel() {
        const active = recorder;
        recorder = null;
        chunks = [];
        if (!active) return;
        active.onstop = null;
        if (active.state !== 'inactive') active.stop();
        stopTracks(active);
    },
};

let playing: HTMLAudioElement | null = null;

const stopPlaying = () => {
    playing?.pause();
    playing = null;
};

const audioPlayer: AudioPlayerAdapter = {
    async play(uri, onProgress) {
        stopPlaying();
        const audio = new Audio(uri);
        playing = audio;
        const report = () =>
            onProgress({
                positionMs: audio.currentTime * 1000,
                durationMs: Number.isFinite(audio.duration) ? audio.duration * 1000 : 0,
            });
        audio.ontimeupdate = report;
        audio.onended = report;
        await audio.play();
        return () => {
            audio.ontimeupdate = null;
            audio.onended = null;
            if (playing === audio) stopPlaying();
        };
    },
    async stop() {
        stopPlaying();
    },
};

const fileSystem: FileSystemAdapter = {
    async readAsBase64(uri) {
        const blob = await (await fetch(uri)).blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
        });
    },
    async writeBase64(_fileName, base64, mimeType) {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        return URL.createObjectURL(new Blob([bytes], {type: mimeType}));
    },
};

const emojiSource: EmojiSourceAdapter = {
    categories: () => [
        {
            key: 'smileys',
            title: 'Smileys',
            emojis: ['😀', '😂', '🥹', '😊', '😍', '😎', '🤔', '😢', '😡', '🥳', '🙃', '😴'],
        },
        {
            key: 'gestures',
            title: 'Gestures',
            emojis: ['👍', '👎', '👏', '🙌', '🙏', '👋', '🤝', '💪', '✌️', '🤞'],
        },
        {
            key: 'hearts',
            title: 'Hearts',
            emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔', '🔥', '✨'],
        },
        {
            key: 'things',
            title: 'Things',
            emojis: ['🎉', '🎂', '☕', '🍕', '🚀', '💡', '📌', '✅', '❌', '👀'],
        },
    ],
};

export const adapters: MatrixAdapters = {
    imagePicker,
    documentPicker,
    audioRecorder: typeof MediaRecorder === 'undefined' ? undefined : audioRecorder,
    audioPlayer,
    clipboard: navigator.clipboard ? clipboard : undefined,
    share: typeof navigator.share === 'function' ? share : undefined,
    fileSystem,
    emojiSource,
};
