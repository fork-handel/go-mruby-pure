import {Directory, File, Paths} from 'expo-file-system';
import {Asset, requestPermissionsAsync} from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import {errorMessage} from '@plaatfm/core/client/error';
import {showErrorMessage, showMessage} from '@plaatfm/core/store/messages_store';

/**
 * The native half of "download" (web gets `index.web.ts`). A dav URL needs the
 * bearer token, so the bytes are fetched with the auth headers into the cache
 * directory first. Photos and videos then go to the media library; anything
 * else opens the share sheet, which is how a file reaches Files/Drive/another
 * app on iOS and Android.
 *
 * Unlike the web half this already streams to disk rather than through
 * memory, so a large file was never the problem here. It takes the signed URL
 * for the same reason web prefers it: no header to send, and nothing to go
 * stale if the token rotates partway through a long download.
 */
export async function downloadToDevice(
    {uri, headers}: {uri: string; headers: Record<string, string>},
    name: string,
    mime?: string,
    /** `oc:downloadURL`, which carries its own signature. */
    signedUrl?: string,
) {
    try {
        const target = new File(new Directory(Paths.cache), name);
        const file = signedUrl
            ? await File.downloadFileAsync(signedUrl, target, {idempotent: true})
            : await File.downloadFileAsync(uri, target, {headers, idempotent: true});

        // A download cut off partway leaves a short file and no error, which is
        // how a video ends up missing its last part. Better to fail loudly.
        const expected = await contentLength(signedUrl ?? uri, signedUrl ? undefined : headers);
        if (expected !== undefined && file.size !== null && file.size !== expected) {
            throw new Error(`incomplete download: got ${file.size} of ${expected} bytes`);
        }

        const isMedia = !!mime && (mime.startsWith('image/') || mime.startsWith('video/'));
        if (isMedia) {
            // Write-only: saving a download never needs to read the library back.
            const {granted} = await requestPermissionsAsync(true);
            if (granted) {
                await Asset.create(file.uri);
                showMessage({title: `»${name}« saved to your library`});
                return;
            }
        }

        if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(file.uri, {mimeType: mime, dialogTitle: name});
            return;
        }
        showMessage({title: `»${name}« downloaded`, desc: file.uri});
    } catch (e) {
        showErrorMessage({title: `Failed to download »${name}«`, desc: errorMessage(e)});
    }
}

/** What the server says the file is, so a short download can be spotted. */
async function contentLength(uri: string, headers?: Record<string, string>) {
    try {
        const res = await fetch(uri, {method: 'HEAD', headers});
        const value = Number(res.headers.get('content-length'));
        return value > 0 ? value : undefined;
    } catch {
        // No answer is not a failure: it only means we cannot check.
        return undefined;
    }
}
