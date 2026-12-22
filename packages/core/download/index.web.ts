import {errorMessage} from '@plaatfm/core/client/error';
import {showErrorMessage} from '@plaatfm/core/store/messages_store';

/**
 * Port of web-pkg/src/helpers/download.ts's `triggerDownloadWithFilename`.
 *
 * The anchor is put in the document and taken out again: a detached `<a>` is
 * not reliably clickable, which is why upstream appends it.
 */
function triggerDownloadWithFilename(url: string, name = '') {
    const a = document.createElement('a');
    a.style.display = 'none';
    document.body.appendChild(a);
    a.href = url;
    // use download attribute to set desired file name
    a.setAttribute('download', name);
    // trigger the download by simulating click
    a.click();
    // cleanup
    document.body.removeChild(a);
}

/**
 * useDownloadFile.ts holds the object URL for 30s -- "long enough for the
 * browser to read it, then free it". Revoking it straight after click()
 * pulls the bytes out from under a save that has only just started, which
 * truncates the file.
 */
const REVOKE_AFTER_MS = 30_000;

/**
 * The web half of "download" (native gets `index.native.ts`).
 *
 * Ported from web-pkg's useDownloadFile: the normal path is a pre-signed URL
 * handed to an `<a download>`, so the browser fetches it itself -- it streams
 * to disk, ranges and resumes, and nothing is held in memory. Upstream only
 * builds a blob for a vault file, whose server bytes are ciphertext.
 *
 * Buffering every download through `fetch` + `blob()` was the bug: a 768MB
 * film had to fit in memory before the save began, and `res.ok` is true as
 * soon as the headers arrive -- a body cut off mid-stream yields a short blob
 * and no error at all. That is how a film arrives missing its last third.
 */
export async function downloadToDevice(
    {uri, headers}: {uri: string; headers: Record<string, string>},
    name: string,
    _mime?: string,
    /** `oc:downloadURL`, which carries its own signature and needs no header. */
    signedUrl?: string,
) {
    try {
        if (signedUrl) {
            triggerDownloadWithFilename(signedUrl, name);
            return;
        }

        // No signed URL: the bytes need our bearer, so they come through here.
        // Still better than nothing, but it is the fallback, not the path.
        const res = await fetch(uri, {headers});
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);

        const blob = await res.blob();
        // A truncated body does not always reject, so the one thing we can check
        // is whether we got what the server said it would send.
        const declared = Number(res.headers.get('content-length'));
        if (declared > 0 && blob.size !== declared) {
            throw new Error(`incomplete download: got ${blob.size} of ${declared} bytes`);
        }

        const objectUrl = URL.createObjectURL(blob);
        triggerDownloadWithFilename(objectUrl, name);
        setTimeout(() => URL.revokeObjectURL(objectUrl), REVOKE_AFTER_MS);
    } catch (e) {
        showErrorMessage({title: `Failed to download »${name}«`, desc: errorMessage(e)});
    }
}
