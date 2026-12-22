import {File as FsFile, UploadType} from 'expo-file-system';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';
import {refreshServerToken} from '@plaatfm/core/auth/token_refresh';
import {tusCreationWithUpload, tusMaxChunkSize, tusMethodOverride, tusSupported} from '@plaatfm/core/store/capabilities_store';
import {
    addUpload,
    findUpload,
    nextQueuedUpload,
    updateUpload,
    type UploadTask,
    type UploadTusOptions,
} from '@plaatfm/core/store/uploads_store';
import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';
import {tusUpload} from '@plaatfm/core/upload/tus';
import {dedupeName, resolveUploadConflicts} from '@plaatfm/core/upload/resolveConflicts';

/** What a picked file can be: a web `File`/`Blob`, or an on-disk file picked on native. */
export type UploadBody = Blob | File | FsFile;

/**
 * The members a native File inherits from its base class. The web typings
 * stub that base out, so they have to be read through this to compile for a
 * platform where an on-disk file never occurs.
 */
type OnDiskFile = {size: number | null; type?: string; lastModified?: number; uri: string};

type UploadClient = Awaited<ReturnType<typeof getClientForServer>>['client'];

async function getActiveServerUrl() {
    const serverUrl = await DatabaseManager.getActiveServerUrl();
    if (!serverUrl) throw new Error('No active server');
    return serverUrl;
}

async function getClientForServer(serverUrl: string) {
    return {client: NetworkManager.getClient(serverUrl), serverUrl};
}

function snapshotTusOptions(serverUrl: string): UploadTusOptions | null {
    if (!tusSupported(serverUrl)) return null;
    return {
        maxChunkSize: tusMaxChunkSize(serverUrl),
        methodOverride: tusMethodOverride(serverUrl),
        creationWithUpload: tusCreationWithUpload(serverUrl),
    };
}

async function maybeRefresh(serverUrl: string, client: UploadClient) {
    const credentials = await getServerCredentials(serverUrl);
    if (credentials?.expiresAt && credentials.expiresAt - Date.now() <= 60_000) {
        const token = await refreshServerToken(serverUrl);
        client.setClientCredentials(token);
    }
}

const putUrl = (client: UploadClient, task: UploadTask) => client.getDavUrl(`/spaces/${task.driveId}${task.path}`);
const folderUrl = (client: UploadClient, task: UploadTask) => client.getDavUrl(`/spaces/${task.driveId}${task.folder}`);

/**
 * XHR rather than fetch: fetch has no upload progress event. XHR exists on both
 * react-native and the web, so this is one code path instead of two.
 */
async function send(client: UploadClient, serverUrl: string, task: UploadTask, body: Blob | File) {
    await maybeRefresh(serverUrl, client);
    return new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', putUrl(client, task));
        for (const [k, v] of Object.entries(client.getRequestHeaders('put'))) xhr.setRequestHeader(k, v);
        xhr.setRequestHeader('Content-Type', body.type || 'application/octet-stream');

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) updateUpload(task.id, {progress: e.loaded / e.total});
        };
        xhr.onload = () => (xhr.status < 400 ? resolve() : reject(new Error(`${xhr.status} ${xhr.statusText}`)));
        xhr.onerror = () => reject(new Error('network error'));
        xhr.send(body);
    });
}

/**
 * A file picked on native is on disk, not in memory: XHR would have to read it
 * all first, so expo-file-system streams it straight out of the file instead
 * (same PUT, and it reports progress of its own).
 */
async function sendFile(client: UploadClient, serverUrl: string, task: UploadTask, file: FsFile) {
    await maybeRefresh(serverUrl, client);
    const upload = file.createUploadTask(putUrl(client, task), {
        httpMethod: 'PUT',
        uploadType: UploadType.BINARY_CONTENT,
        headers: {
            ...client.getRequestHeaders('put'),
            'Content-Type': (file as unknown as OnDiskFile).type || 'application/octet-stream',
        },
        onProgress: ({bytesSent, totalBytes}) => {
            if (totalBytes > 0) updateUpload(task.id, {progress: bytesSent / totalBytes});
        },
    });
    const result = await upload.uploadAsync();
    if (!result) throw new Error('upload failed');
    if (result.status >= 400) throw new Error(`${result.status}`);
}

/**
 * The resumable path, used whenever the server advertises tus. tus-js-client
 * takes a `Blob`/`File` in the browser and an object with a `uri` property on
 * react-native (docs/api.md: it resolves the URI itself) — an on-disk file must
 * be handed over as its uri, because expo's `File.slice()` reads the whole file
 * through `bytesSync()` and then builds a Blob out of bytes, which react-native
 * refuses outright ("Creating blobs from 'ArrayBuffer' and 'ArrayBufferView'
 * are not supported").
 */
async function sendResumable(client: UploadClient, serverUrl: string, task: UploadTask, body: UploadBody) {
    await tusUpload({
        endpoint: folderUrl(client, task),
        name: task.name,
        serverUrl,
        body: body instanceof FsFile ? {uri: (body as unknown as OnDiskFile).uri} : (body as Blob),
        mtime: task.mtime,
        tus: task.tus,
        headers: async () => {
            await maybeRefresh(serverUrl, client);
            return client.getRequestHeaders('put');
        },
        onProgress: (bytesUploaded, bytesTotal) => {
            if (bytesTotal > 0) updateUpload(task.id, {progress: bytesUploaded / bytesTotal});
        },
    });
}

async function upload(client: UploadClient, serverUrl: string, task: UploadTask, body: UploadBody) {
    if (task.tus) return sendResumable(client, serverUrl, task, body);
    await (body instanceof FsFile
        ? sendFile(client, serverUrl, task, body)
        : send(client, serverUrl, task, body as Blob));
}

/** One upload at a time: simple, and it keeps the server's rate limits happy. */
let running = false;

async function drain() {
    if (running) return;
    running = true;
    try {
        for (;;) {
            const next = nextQueuedUpload();
            if (!next) break;
            const body = bodies.get(next.id);
            if (!body) {
                updateUpload(next.id, {status: 'error', error: 'file missing'});
                continue;
            }
            updateUpload(next.id, {status: 'uploading'});
            try {
                const {client, serverUrl} = await getClientForServer(next.serverUrl);
                await upload(client, serverUrl, next, body);
                updateUpload(next.id, {status: 'done', progress: 1});
                bodies.delete(next.id);
                // Refresh the destination folder's listing so the uploaded file
                // appears without a reload (opencloud-web refetches on upload
                // success; the SSE handler does not refetch resources, and the
                // spaces route only loads on navigation).
                await fetchResourcesByPath(serverUrl, next.driveId, next.folder);
            } catch (e) {
                // Keep the body so retry() can resend it.
                updateUpload(next.id, {status: 'error', error: e instanceof Error ? e.message : String(e)});
            }
        }
    } finally {
        running = false;
    }
}

/** File handles are kept out of the uploads store: it holds plain, copyable task state only. */
const bodies = new Map<string, UploadBody>();

/**
 * A name already taken at `folder` prompts ResourceConflictModal.tsx (per
 * name, honoring "apply to all") before it's queued — skip drops the file,
 * replace queues it under the same name (a PUT overwrites), keep-both
 * queues it under a deduped name.
 */
export async function enqueue(driveId: string, folder: string, files: UploadBody[], names?: string[]) {
    const requested = files.map((file, i) => names?.[i] ?? (file as File).name ?? `upload-${Date.now()}`);

    let existingNames = new Set<string>();
    let serverUrl: string;
    try {
        serverUrl = await getActiveServerUrl();
    } catch {
        // No active server: fail each file visibly instead of dropping silently.
        files.forEach((file, i) => {
            const name = requested[i];
            const id = `${Date.now()}-${i}-${name}`;
            addUpload({
                id,
                serverUrl: '',
                driveId,
                folder: `/${folder}`.replace(/\/+/g, '/'),
                path: `${folder}/${name}`.replace(/\/+/g, '/'),
                name,
                size: file instanceof FsFile ? ((file as unknown as OnDiskFile).size ?? 0) : file.size,
                mtime: (file as unknown as OnDiskFile).lastModified,
                tus: null,
            });
            updateUpload(id, {status: 'error', error: 'No active server'});
        });
        return;
    }

    try {
        const {client} = await getClientForServer(serverUrl);
        existingNames = new Set((await client.list(driveId, folder)).children.map((r) => r.name));
    } catch {
        // Listing failed (e.g. offline) — fall back to uploading straight through.
    }

    const conflicting = requested.filter((name) => existingNames.has(name));
    const resolutions = conflicting.length ? await resolveUploadConflicts(conflicting) : new Map();
    const tus = snapshotTusOptions(serverUrl);

    const taken = new Set(existingNames);
    files.forEach((file, i) => {
        let name = requested[i];
        const strategy = resolutions.get(name);
        if (strategy === 'SKIP') return;
        if (strategy === 'KEEP_BOTH') name = dedupeName(name, taken);
        taken.add(name);

        const task = addUpload({
            id: `${Date.now()}-${i}-${name}`,
            serverUrl,
            driveId,
            folder: `/${folder}`.replace(/\/+/g, '/'),
            path: `${folder}/${name}`.replace(/\/+/g, '/'),
            name,
            size: file instanceof FsFile ? ((file as unknown as OnDiskFile).size ?? 0) : file.size,
            mtime: (file as unknown as OnDiskFile).lastModified,
            tus,
        });
        bodies.set(task.id, file);
    });
    void drain();
}

export function retry(id: string) {
    const task = findUpload(id);
    if (!task || task.status !== 'error') return;
    updateUpload(id, {status: 'queued', progress: 0, error: undefined});
    void drain();
}
