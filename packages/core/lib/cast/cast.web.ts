import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {debug} from '@plaatfm/ui/debug';

const log = debug('plaat:cast');

/**
 * The SDK itself is a `<script>` in the html shell (src/app/+html.tsx), which
 * is how Google says to load it: "All pages of your app must refer to the
 * library as follows", with `__onGCastApiAvailable` set before it
 * (developers.google.com/cast/docs/web_sender/integrate).
 *
 * That is also what makes it load exactly once. Injecting it from here ran
 * twice -- the app loads its extensions on mount and again when the token
 * arrives -- and the second copy threw `NotSupportedError` on the custom
 * element the first had already defined, taking the framework with it.
 */
declare global {
    interface Window {
        __onGCastApiAvailable?: (available: boolean) => void;
        /** Set by the shell's hook before the bundle boots. */
        __gcastAvailable?: boolean;
    }
    const cast: any;
    const chrome: any;
}

let available = false;

export function isCastAvailable() {
    return available;
}

/**
 * Points the already-loaded SDK at the receiver. The app knows the receiver
 * id and the shell does not, so the shell parks the SDK's verdict and this
 * finishes the `initializeCastApi` half of Google's example.
 */
export function loadCastSdk(receiverApplicationId: string) {
    if (typeof window === 'undefined') return () => {};

    const start = () => {
        available = window.__gcastAvailable === true;
        log('sdk available', available);
        if (!available) return;

        cast.framework.CastContext.getInstance().setOptions({
            receiverApplicationId,
            autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
        });
    };

    // The verdict may already be in -- the shell's script runs first -- or it
    // may land while the app is booting.
    if (window.__gcastAvailable !== undefined) start();
    window.addEventListener('gcastapiavailable', start);

    return () => window.removeEventListener('gcastapiavailable', start);
}

/**
 * Sends the file to the current receiver, asking for a session first if there
 * is none. The TV fetches the bytes itself and cannot send our auth header,
 * so this needs `oc:downloadURL` -- the server's pre-signed URL -- which is
 * also why a resource without one cannot be cast.
 */
export async function castResource(resource: Resource) {
    if (!resource.downloadURL) throw new Error('No download URL for this file');

    const context = cast.framework.CastContext.getInstance();
    let session = context.getCurrentSession();
    if (!session) {
        await context.requestSession();
        session = context.getCurrentSession();
    }
    if (!session) throw new Error('No cast session available');

    const media = new chrome.cast.media.MediaInfo(resource.downloadURL, resource.mime ?? 'application/octet-stream');
    await session.loadMedia(new chrome.cast.media.LoadRequest(media));
    log('cast', resource.name);
}
