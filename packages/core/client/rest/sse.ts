import NetInfo from '@react-native-community/netinfo';

import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';
import {onRefreshFailed, refreshServerToken} from '@plaatfm/core/auth/token_refresh';

export type ParsedSseEvent = {type: string; data: unknown; id?: string};

export type ServerEvent = {type: string; data: unknown};

export type MessageType = (typeof MESSAGE_TYPE)[keyof typeof MESSAGE_TYPE];

/** MESSAGE_TYPE in web-client/src/sse/index.ts. */
export const MESSAGE_TYPE = {
    NOTIFICATION: 'userlog-notification',
    POSTPROCESSING_FINISHED: 'postprocessing-finished',
    FILE_LOCKED: 'file-locked',
    FILE_UNLOCKED: 'file-unlocked',
    FILE_TOUCHED: 'file-touched',
    ITEM_RENAMED: 'item-renamed',
    ITEM_TRASHED: 'item-trashed',
    ITEM_RESTORED: 'item-restored',
    ITEM_MOVED: 'item-moved',
    ITEM_FAVORITE_ADDED: 'item-favorite-added',
    ITEM_FAVORITE_REMOVED: 'item-favorite-removed',
    FOLDER_CREATED: 'folder-created',
    SPACE_CREATED: 'space-created',
    SPACE_DISABLED: 'space-disabled',
    SPACE_ENABLED: 'space-enabled',
    SPACE_DELETED: 'space-deleted',
    SPACE_MEMBER_ADDED: 'space-member-added',
    SPACE_MEMBER_REMOVED: 'space-member-removed',
    SPACE_SHARE_UPDATED: 'space-share-updated',
    SHARE_CREATED: 'share-created',
    SHARE_REMOVED: 'share-removed',
    SHARE_UPDATED: 'share-updated',
    LINK_CREATED: 'link-created',
    LINK_REMOVED: 'link-removed',
    LINK_UPDATED: 'link-updated',
    BACKCHANNEL_LOGOUT: 'backchannel-logout',
} as const;

const ENDPOINT = '/ocs/v2.php/apps/notifications/api/v1/notifications/sse';

/**
 * The SSE wire format (what `@microsoft/fetch-event-source` parses for
 * opencloud-web): `event`, multi-line `data`, `id` and `retry` fields, with
 * comment lines starting `:` ignored and the event type defaulting to
 * `message`. Returns the events completed so far, the unterminated tail and
 * the last server-suggested reconnect delay.
 */
export function parseSseBuffer(buffer: string): {
    events: ParsedSseEvent[];
    rest: string;
    retry?: number;
    sawComment: boolean;
} {
    const events: ParsedSseEvent[] = [];
    let rest = buffer;
    let retry: number | undefined;
    let sawComment = false;

    let split: number;
    while ((split = rest.indexOf('\n\n')) !== -1) {
        const frame = rest.slice(0, split);
        rest = rest.slice(split + 2);

        let type = 'message';
        let id: string | undefined;
        const dataLines: string[] = [];

        for (const line of frame.split('\n')) {
            if (!line || line.startsWith(':')) {
                if (line.startsWith(':')) {
                    sawComment = true;
                }
                continue;
            }
            const colon = line.indexOf(':');
            const field = colon === -1 ? line : line.slice(0, colon);
            let value = colon === -1 ? '' : line.slice(colon + 1);
            if (value.startsWith(' ')) {
                value = value.slice(1);
            }

            switch (field) {
                case 'event':
                    type = value;
                    break;
                case 'data':
                    dataLines.push(value);
                    break;
                case 'id':
                    id = value;
                    break;
                case 'retry':
                    if (/^\d+$/.test(value)) {
                        retry = Number(value);
                    }
                    break;
                default:
                    break;
            }
        }

        if (!dataLines.length) {
            continue;
        }

        const raw = dataLines.join('\n');
        let data: unknown = raw;
        try {
            data = JSON.parse(raw);
        } catch {
            // a non-JSON payload is still worth delivering
        }
        events.push({type, data, id});
    }

    return {events, rest, retry, sawComment};
}

/** Reconnect if no chunk arrives for this long after keepalive comments
 *  have been observed (server sends `:keepalive` every 30s when
 *  SSE_KEEPALIVE_INTERVAL is set): three missed heartbeats. */
const HEARTBEAT_WATCHDOG_MS = 90_000;
const STALE = Symbol('stale');

/**
 * Server-pushed cache-invalidation events over SSE.
 *
 * Ported from the deleted src/api/old/sse.ts, but parameterized by serverUrl
 * and backed by the mattermost-mobile-style NetworkManager client instead of
 * the old global apiConfig/freshToken singleton. EventSource cannot send an
 * Authorization header, so we stream a fetch body (same as before). On native
 * react-native fetch may not support body.getReader; in that case this returns
 * a no-op unsubscribe and the app relies on refetching.
 */
export function subscribeToServerEvents(
    serverUrl: string,
    onEvent: (event: ServerEvent) => void,
    signal?: AbortSignal,
    onReconnect?: () => void,
): () => void {
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort);

    let attempt = 0;
    let connectedOnce = false;
    let lastEventId = '';
    let retryMs: number | undefined;

    // Connectivity returning interrupts the backoff sleep instead of
    // waiting it out: the user is back on a network, reconnect now.
    let wakeBackoff: (() => void) | null = null;
    const interruptibleSleep = (ms: number) =>
        new Promise<void>((resolve) => {
            const timer = setTimeout(() => {
                wakeBackoff = null;
                resolve();
            }, ms);
            wakeBackoff = () => {
                clearTimeout(timer);
                wakeBackoff = null;
                resolve();
            };
        });
    const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
        if (state.isConnected) {
            attempt = 0;
            wakeBackoff?.();
        }
    });

    const connect = async (refreshedAfter401 = false): Promise<void> => {
        // Per-attempt controller: the watchdog aborts this attempt only,
        // without tripping the outer subscription's abort checks.
        const attemptController = new AbortController();
        controller.signal.addEventListener('abort', () => attemptController.abort(), {once: true});
        try {
            const client = NetworkManager.getClient(serverUrl);
            const credential = await getServerCredentials(serverUrl);
            if (
                credential?.token &&
                credential?.refreshToken &&
                credential.expiresAt &&
                credential.expiresAt - Date.now() <= 60_000
            ) {
                // Access tokens live ~5 minutes (specs/02). SSE uses raw fetch so it
                // bypasses the API client's 401-refresh; proactively refresh to avoid
                // connecting with a stale token and then spinning on 401 retries.
                try {
                    const token = await refreshServerToken(serverUrl);
                    client.setClientCredentials(token);
                } catch {
                    // Best effort before connect; a 401 below will handle hard failure.
                }
            }

            const base = client.getBaseUrl().replace(/\/+$/, '');
            const headers = client.getRequestHeaders('get') as Record<string, string>;
            const xhr = new XMLHttpRequest();
            xhr.open('GET', `${base}${ENDPOINT}`);
            const reqHeaders: Record<string, string> = {
                ...headers,
                Accept: 'text/event-stream',
                ...(lastEventId ? {'Last-Event-ID': lastEventId} : {}),
            };
            for (const [k, v] of Object.entries(reqHeaders)) {
                xhr.setRequestHeader(k, String(v));
            }
            xhr.responseType = 'text';

            const status = await new Promise<number>((resolve, reject) => {
                xhr.onreadystatechange = () => {
                    if (xhr.readyState === 2) resolve(xhr.status);
                    if (xhr.readyState === 4 && xhr.status === 0) reject(new Error('sse network error'));
                };
                xhr.onerror = () => reject(new Error('sse network error'));
                xhr.onabort = () => reject(new DOMException('Aborted', 'AbortError'));
                attemptController.signal.addEventListener('abort', () => xhr.abort(), {once: true});
                xhr.send();
            });

            if (status === 401 && !refreshedAfter401) {
                try {
                    const token = await refreshServerToken(serverUrl);
                    client.setClientCredentials(token);
                    attempt = 0;
                } catch (error) {
                    if (onRefreshFailed(serverUrl, error)) {
                        return;
                    }
                    // Server unreachable: back off and reconnect below.
                    throw error;
                }
                if (!controller.signal.aborted) {
                    return connect(true);
                }
                return;
            }

            if (status < 200 || status >= 300) {
                throw new Error(`sse ${status}`);
            }
            attempt = 0;

            let offset = 0;
            const readChunk = () => new Promise<string | null>((resolve, reject) => {
                if (xhr.readyState === 4) {
                    const chunk = xhr.responseText.slice(offset);
                    offset = xhr.responseText.length;
                    resolve(chunk || null);
                    return;
                }
                xhr.onprogress = () => {
                    const chunk = xhr.responseText.slice(offset);
                    offset = xhr.responseText.length;
                    if (chunk) {
                        xhr.onprogress = null as any;
                        resolve(chunk);
                    }
                };
                xhr.onloadend = () => {
                    const chunk = xhr.responseText.slice(offset);
                    offset = xhr.responseText.length;
                    resolve(chunk || null);
                };
                xhr.onerror = () => reject(new Error('sse network error'));
            });
            const reader = {read: async () => {
                const value = await readChunk();
                if (value === null) return {done: true, value: undefined};
                return {done: false, value: new TextEncoder().encode(value)};
            }};

            // A stream that comes back after a drop has lost the events
            // published while it was down; the caller resyncs on reconnect
            // (mattermost-mobile's websocket-manager reconnect hook).
            if (connectedOnce) {
                onReconnect?.();
            }
            connectedOnce = true;

            const decoder = new TextDecoder();
            let buffer = '';
            let lastChunkAt = Date.now();
            let heartbeatSeen = false;

            for (;;) {
                const read = reader.read();
                // The watchdog only arms once keepalive comments have been
                // observed: against a server with keepalive disabled, a
                // healthy idle stream is legitimately silent indefinitely.
                let result: ReadableStreamReadResult<Uint8Array> | typeof STALE;
                if (heartbeatSeen) {
                    let timer: ReturnType<typeof setTimeout>;
                    const timeout = new Promise<typeof STALE>((resolve) => {
                        timer = setTimeout(
                            () => resolve(STALE),
                            Math.max(0, HEARTBEAT_WATCHDOG_MS - (Date.now() - lastChunkAt)),
                        );
                    });
                    result = await Promise.race([read, timeout]);
                    clearTimeout(timer!);
                } else {
                    result = await read;
                }
                if (result === STALE) {
                    // Half-open connection (sleep, NAT drop): abort and let
                    // the reconnect path below re-establish the stream.
                    attemptController.abort();
                    break;
                }
                const {done, value} = result;
                if (done) {
                    break;
                }
                lastChunkAt = Date.now();
                buffer += decoder.decode(value, {stream: true});

                const parsed = parseSseBuffer(buffer);
                buffer = parsed.rest;
                if (parsed.sawComment) {
                    heartbeatSeen = true;
                }
                if (parsed.retry !== undefined) {
                    retryMs = parsed.retry;
                }
                for (const event of parsed.events) {
                    if (event.id) {
                        lastEventId = event.id;
                    }
                    onEvent({type: event.type, data: event.data});
                }
            }
        } catch {
            // caller unsubscribed or stream dropped; retry below unless aborted
        }

        if (controller.signal.aborted) {
            return;
        }
        // A server `retry:` wins; otherwise back off exponentially with jitter
        // so many clients don't reconnect in lockstep.
        const backoff = Math.min(30_000, 1000 * 2 ** attempt++);
        const wait = retryMs ?? backoff + Math.floor(Math.random() * 1000);
        await interruptibleSleep(wait);
        if (!controller.signal.aborted) {
            return connect();
        }
        return undefined;
    };

    void connect();

    return () => {
        signal?.removeEventListener('abort', abort);
        unsubscribeNetInfo();
        wakeBackoff?.();
        controller.abort();
    };
}
