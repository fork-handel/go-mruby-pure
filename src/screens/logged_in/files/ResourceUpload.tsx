import {Platform} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import {File as FsFile} from 'expo-file-system';
import {enqueue, type UploadBody} from '@plaatfm/core/upload/queue';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Ported from web-app-files/src/components/AppBar/Upload/ResourceUpload.vue.
 * Drops pause/resume, the Directory Picker API and remote-import handling —
 * this queue (packages/core/upload/queue.ts) is a plain sequential XHR queue with none
 * of that, so there's nothing here to drive them off.
 *
 * Web: react-native-web renders to a real DOM, so a hidden `<input type="file">`
 * created with `document.createElement` and `.click()`-ed gets the native file
 * picker with zero new deps — same trick the Vue version uses via a template
 * ref, just built by hand instead of JSX since RN has no `<input>` element.
 * Native: expo-document-picker's system picker, copied into the cache
 * directory so the queue can stream the bytes off disk. Folder upload has no
 * native counterpart (neither picker can return a directory tree), so it stays
 * web-only.
 */
/**
 * The file picker, shared by this component and by
 * FilesCreateOrUploadMenu.tsx's "Files Upload"/"Folder Upload" items (which
 * need the raw file list to create parent folders first, so they can't just
 * call `enqueue` themselves the way this component's own click handler does).
 * Native: the document picker, or an empty array for a folder upload, which
 * it can't do.
 */
export function pickFiles(directory: boolean): Promise<UploadBody[]> {
    if (Platform.OS !== 'web') return directory ? Promise.resolve([]) : pickDocuments();
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = true;
        if (directory) input.setAttribute('webkitdirectory', 'true');
        input.onchange = () => resolve(input.files ? Array.from(input.files) : []);
        input.click();
    });
}

/**
 * The picker copies into the cache directory, but names that copy itself —
 * after an internal id for a camera-roll asset, after the content provider's
 * display name on Android. Rename it to what the user picked, which is the
 * name the queue uploads under.
 */
export function cacheFile(uri: string, name?: string | null) {
    const file = new FsFile(uri);
    if (name && name !== file.name) {
        try {
            // rename is inherited, and the web typings stub that base class out; a
            // cache file only ever exists on native, where the method is there.
            (file as unknown as {rename: (to: string) => void}).rename(name);
        } catch {
            // Name already taken in the cache dir — upload it as it landed.
        }
    }
    return file;
}

/** The picked documents as on-disk files the upload queue can stream. */
async function pickDocuments(): Promise<UploadBody[]> {
    const result = await DocumentPicker.getDocumentAsync({multiple: true});
    if (result.canceled) return [];
    return result.assets.map((asset) => cacheFile(asset.uri, asset.name));
}

/**
 * The camera roll, for the native-only "Media Upload" item: a phone's photos
 * and videos aren't reachable through the document picker on either platform.
 */
export async function pickMedia(): Promise<UploadBody[]> {
    // The picker itself needs no permission; asking first only avoids iOS
    // prompting after an unedited video has already been chosen.
    await ImagePicker.requestMediaLibraryPermissionsAsync();
    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
    });
    if (result.canceled) return [];
    return result.assets.map((asset) => cacheFile(asset.uri, asset.fileName));
}

export default function ResourceUpload({
    driveId,
    folder,
    label = 'Files',
    onPick,
}: {
    driveId: string;
    folder: string;
    label?: string;
    onPick?: () => void;
}) {
    async function triggerUpload() {
        const files = await pickFiles(false);
        if (files.length) void enqueue(driveId, folder, files);
        else onPick?.();
    }

    return (
        <GtkButton
            accessibilityRole='button'
            accessibilityLabel={label}
            onPress={triggerUpload}
            className='w-full flex-row items-center gap-2 px-2 py-2'
        >
            <GtkImage name='upload' />
            <GtkLabel className=''>{label}</GtkLabel>
        </GtkButton>
    );
}
