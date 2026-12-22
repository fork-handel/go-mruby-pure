import {Platform} from 'react-native';
import {randomUUID} from 'expo-crypto';
import * as tus from 'tus-js-client';
import {tusMaxChunkSize, tusMethodOverride, tusCreationWithUpload} from '@plaatfm/core/store/capabilities_store';

/**
 * The tus transport. Options are the ones web runs with, from
 * web-pkg/src/composables/upload/useUpload.ts (`tusOptions`) and
 * web-pkg/src/services/uppy/uppyService.ts (`useTus`) — we talk to
 * tus-js-client directly because uppy's share of the work (queue, conflicts,
 * progress UI) is already ours.
 *
 * Protocol per the OpenCloud docs: POST to the parent collection with
 * `Upload-Length` and a base64 `Upload-Metadata`, then PATCH at `Upload-Offset`
 * with `Content-Type: application/offset+octet-stream`. tus-js-client does all
 * of that, including the HEAD that finds the server's real offset on resume.
 */

export type TusOptions = {
    maxChunkSize: number;
    methodOverride: boolean;
    creationWithUpload: boolean;
};

export type TusUpload = {
    /** DAV URL of the folder the file goes into: tus creates against the collection. */
    endpoint: string;
    name: string;
    /** The server whose capabilities are read when no snapshot is passed. */
    serverUrl: string;
    /** A web `File`/`Blob`, or `{ uri }` for a file on disk on native. */
    body: Blob | {uri: string};
    mtime?: number;
    headers: () => Promise<Record<string, string>>;
    onProgress?: (bytesUploaded: number, bytesTotal: number) => void;
    /** Snapshot from enqueue time; falls back to that server's capabilities. */
    tus?: TusOptions | null;
};

/** react-native-tus-client, which is only loadable where its native half is. */
type NativeUploadCtor = new (
    path: string,
    options: {
        endpoint: string;
        headers?: Record<string, string>;
        metadata?: Record<string, string>;
        chunkSize?: number;
        onError?: (error: Error) => void;
        onProgress?: (bytesUploaded: number, bytesTotal: number) => void;
        onSuccess?: () => void;
    },
) => {start: () => void; abort: () => void; url?: string};

/**
 * Required lazily: its module body does `new NativeEventEmitter(RNTusClient)`,
 * which throws at import time when the native module isn't linked — which it
 * isn't until the module's 2019 build files are brought up to date (see
 * docs/parity/upload.md). Until then native falls through to tus-js-client.
 */
function nativeClient(): NativeUploadCtor | null {
    if (Platform.OS === 'web') return null;
    try {
        return (require('react-native-tus-client') as {Upload: NativeUploadCtor}).Upload;
    } catch {
        return null;
    }
}

/**
 * `X-Requested-With` tells the server not to send `Www-Authenticate`, which would
 * otherwise pop the browser's own login dialog.
 */
async function getHeaders(opts: TusUpload): Promise<Record<string, string>> {
    const headers = await opts.headers();
    return {
        ...headers,
        'X-Request-ID': randomUUID(),
        'X-Requested-With': 'XMLHttpRequest',
    };
}

/**
 * `Upload-Metadata`, per the "Supported Upload-Metadata" table in the
 * OpenCloud docs: `filename` mandatory, `mtime` in Unix seconds recommended.
 * `name` rides along because that is the key web's allowlist
 * (`TUS_ALLOWED_META_FIELDS`) puts on the wire — @uppy/tus copies it to
 * `filename` rather than replacing it.
 */
function metadata(upload: TusUpload) {
    const meta: Record<string, string> = {filename: upload.name, name: upload.name};
    if (upload.mtime) meta.mtime = String(Math.floor(upload.mtime / 1000));
    return meta;
}

/**
 * @uppy/tus's `defaultOnShouldRetry`, minus its rate-limit queue: a 4xx means
 * the server has made up its mind, anything else is worth another go. 409 and
 * 423 are excepted because they are transient — a mismatched `Upload-Offset`
 * and a resume that came too soon after a pause.
 *
 * Deliberately *not* web's override (uppyService.ts:183), which returns false
 * for any status >= 500. That treats a gateway 504 as "the upload is gone on
 * the server side" and gives up, which is exactly the unresumable failure we
 * are fixing; tus-js-client's own retry re-HEADs and continues from the real
 * offset instead.
 */
function onShouldRetry(err: tus.DetailedError) {
    const status = err?.originalResponse?.getStatus();
    if (status != null && status >= 400 && status < 500 && status !== 409 && status !== 423) {
        return false;
    }
    return true;
}

function resolveTusOptions(opts: TusUpload): TusOptions {
    return (
        opts.tus ?? {
            maxChunkSize: tusMaxChunkSize(opts.serverUrl),
            methodOverride: tusMethodOverride(opts.serverUrl),
            creationWithUpload: tusCreationWithUpload(opts.serverUrl),
        }
    );
}

/** The JS client, used on web and wherever the native module isn't linked. */
function upload(opts: TusUpload) {
    const tusOptions = resolveTusOptions(opts);
    return new Promise<void>((resolve, reject) => {
        // The 4.3.1 typings only name the browser inputs; `{ uri }` is the
        // documented react-native one (docs/api.md) and BrowserFileReader handles it.
        const task = new tus.Upload(opts.body as File, {
            endpoint: opts.endpoint,
            metadata: metadata(opts),
            chunkSize: tusOptions.maxChunkSize || Number.POSITIVE_INFINITY,
            overridePatchMethod: tusOptions.methodOverride,
            uploadDataDuringCreation: tusOptions.creationWithUpload,
            retryDelays: [0, 500, 1000],
            removeFingerprintOnSuccess: true,
            onShouldRetry,
            // Re-signed per request: a chunked upload outlives the access token that
            // started it, and tus-js-client reuses these headers for every PATCH.
            onBeforeRequest: async (req) => {
                for (const [k, v] of Object.entries(await getHeaders(opts))) req.setHeader(k, v);
            },
            onProgress: (bytesUploaded, bytesTotal) => opts.onProgress?.(bytesUploaded, bytesTotal),
            onSuccess: () => resolve(),
            onError: (error) => reject(error),
        });
        task.start();
    });
}

/**
 * The native client (TUSKit / tus-android-client) when it is linked: it uploads
 * straight off the path, so nothing has to pass through the JS bridge. It takes
 * fixed headers rather than a per-request hook, so the token is stamped once —
 * acceptable because the native side holds the whole upload.
 */
async function uploadNative(Upload: NativeUploadCtor, opts: TusUpload, path: string) {
    const headers = await getHeaders(opts);
    const tusOptions = resolveTusOptions(opts);
    return new Promise<void>((resolve, reject) => {
        new Upload(path, {
            endpoint: opts.endpoint,
            headers,
            metadata: metadata(opts),
            // Patched in: without it TUSKit sends the whole remaining file in one
            // PATCH, which a server announcing a maximum chunk size rejects.
            chunkSize: tusOptions.maxChunkSize || undefined,
            onProgress: (bytesUploaded, bytesTotal) => opts.onProgress?.(bytesUploaded, bytesTotal),
            onSuccess: () => resolve(),
            onError: (error) => reject(error),
        }).start();
    });
}

export function tusUpload(opts: TusUpload) {
    const path = 'uri' in opts.body ? opts.body.uri : undefined;
    const Native = path ? nativeClient() : null;
    if (Native && path) return uploadNative(Native, opts, path.replace(/^file:\/\//, ''));
    return upload(opts);
}
