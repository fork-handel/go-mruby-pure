import CastContext, {CastState} from 'react-native-google-cast';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

/**
 * Chromecast on iOS and Android, through react-native-google-cast's wrapper
 * around Google's native sender SDKs. The web half is a different SDK
 * entirely -- a browser script -- so it lives in cast.web.ts.
 *
 * The native SDK is set up by the library's own Expo config plugin, which the
 * app.json plugins list names: it is what puts `GCKCastContext.setSharedInstanceWith`
 * into the iOS AppDelegate and the receiver id into the Android manifest.
 * There is nothing for this file to load.
 */
let available = false;

CastContext.getCastState()
    .then((state) => {
        available = state !== null && state !== CastState.NO_DEVICES_AVAILABLE;
    })
    .catch(() => {
        // No Play Services, no Cast support, or a simulator: not castable.
    });

CastContext.onCastStateChanged((state) => {
    available = state !== CastState.NO_DEVICES_AVAILABLE;
});

/** The receiver id is the plugin's, applied natively; nothing to load here. */
export function loadCastSdk(_receiverApplicationId: string) {
    return () => {};
}

export function isCastAvailable() {
    return available;
}

/**
 * Sends the file to the receiver, asking for one first if no session is up.
 * The TV fetches the bytes itself and cannot send our auth header, so this
 * needs `oc:downloadURL` -- the server's pre-signed URL -- which is also why
 * a resource without one cannot be cast. The same constraint as the web half.
 */
export async function castResource(resource: Resource) {
    if (!resource.downloadURL) throw new Error('No download URL for this file');

    const sessionManager = CastContext.getSessionManager();
    let session = await sessionManager.getCurrentCastSession();

    if (!session) {
        // The device picker. It resolves as soon as the sheet closes, so the
        // session has to be asked for again afterwards.
        await CastContext.showCastDialog();
        session = await sessionManager.getCurrentCastSession();
    }

    if (!session) throw new Error('No Cast device selected');

    await session.getClient().loadMedia({
        mediaInfo: {
            contentUrl: resource.downloadURL,
            contentType: resource.mime,
            metadata: {type: 'generic', title: resource.name},
        },
    });
}
