// GTK shell auth: the native host owns the OIDC session (it has the refresh
// token and does the browser + loopback sign-in), and the webview only ever
// holds an access token. The host pushes tokens with
// `window.postMessage({name: 'opencloud-embed:update-token', data: {...}})`
// after the page asks over WebKit's `plaatAuth` message handler.
//
// Same message names as opencloud-web's embed delegated auth
// (packages/web-pkg/src/composables/embedMode/useEmbedMode.ts), but the request
// travels over the native bridge instead of postMessage, and the page never
// keeps a refresh token: rotating it in two places would invalidate the other.

import {setServerCredentials} from '@plaatfm/core/utils/credentials';
import {logWarning} from '@plaatfm/core/utils/log';

import type {ShellSession} from '@plaatfm/core/auth/shell_auth';

type TokenPayload = {
    access_token?: string;
    expires_in?: number;
    expires_at?: number;
    session_id?: string;
    server_url?: string;
};

type Pending = {
    resolve: (payload: TokenPayload | null) => void;
    timer: ReturnType<typeof setTimeout>;
};

type WebkitGlobal = {
    webkit?: {
        messageHandlers?: Record<string, {postMessage(message: string): void}>;
    };
};

const REQUEST_TIMEOUT_MS = 10_000;
const DEFAULT_LIFETIME_MS = 5 * 60 * 1000;

const pending = new Map<string, Pending>();
let sequence = 0;
let listening = false;

const bridge = () => (globalThis as WebkitGlobal).webkit?.messageHandlers?.plaatAuth;

export function isShellHost(): boolean {
    return !!bridge();
}

function listen() {
    if (listening) {
        return;
    }
    listening = true;

    globalThis.addEventListener?.('message', (event: MessageEvent) => {
        // The shell evaluates JS in this same page, so a same-window message
        // is the only legitimate source.
        const self = globalThis as unknown as MessageEventSource;
        if (event.source !== self) {
            return;
        }
        if (event.data?.name !== 'opencloud-embed:update-token') {
            return;
        }

        const data = (event.data?.data ?? {}) as TokenPayload;
        if (!data.access_token) {
            return;
        }

        for (const [requestId, entry] of pending) {
            clearTimeout(entry.timer);
            pending.delete(requestId);
            entry.resolve(data);
        }
    });
}

/** Ask the shell for a token; resolves null if the bridge is absent or silent. */
function requestToken(serverUrl?: string): Promise<TokenPayload | null> {
    const handler = bridge();
    if (!handler) {
        return Promise.resolve(null);
    }

    listen();
    const requestId = `plaat-auth-${++sequence}`;

    return new Promise((resolve) => {
        const timer = setTimeout(() => {
            pending.delete(requestId);
            resolve(null);
        }, REQUEST_TIMEOUT_MS);

        pending.set(requestId, {resolve, timer});

        try {
            handler.postMessage(
                JSON.stringify({
                    name: 'opencloud-embed:request-token',
                    requestId,
                    serverUrl,
                }),
            );
        } catch {
            clearTimeout(timer);
            pending.delete(requestId);
            resolve(null);
        }
    });
}

function expiryOf(payload: TokenPayload): number {
    if (typeof payload.expires_in === 'number' && payload.expires_in > 0) {
        return Date.now() + payload.expires_in * 1000;
    }
    if (typeof payload.expires_at === 'number' && payload.expires_at > 0) {
        // Seconds or milliseconds, depending on the host.
        return payload.expires_at > 1_000_000_000_000 ? payload.expires_at : payload.expires_at * 1000;
    }
    return Date.now() + DEFAULT_LIFETIME_MS;
}

/**
 * Store the shell's token as this webview's credential. Empty refresh/client
 * fields deliberately drop any OIDC state a previous app version left in
 * localStorage: the shell is the only thing allowed to refresh.
 */
async function adopt(payload: TokenPayload, fallbackServerUrl?: string): Promise<ShellSession | null> {
    const accessToken = payload.access_token;
    const serverUrl = (payload.server_url || fallbackServerUrl || '').replace(/\/+$/, '');

    if (!accessToken || !serverUrl) {
        logWarning('shell auth: token without a server url', {hasToken: !!accessToken, serverUrl});
        return null;
    }

    // The shell handing us its session token is an explicit sign-in.
    await setServerCredentials(
        serverUrl,
        accessToken,
        {
            expiresAt: expiryOf(payload),
            refreshToken: '',
            clientId: '',
        },
        {allowAfterRemoval: true},
    );

    return {serverUrl, accessToken};
}

let boot: Promise<ShellSession | null> | undefined;

export function ensureShellSession(): Promise<ShellSession | null> {
    if (!isShellHost()) {
        return Promise.resolve(null);
    }

    if (!boot) {
        boot = requestToken().then((payload) => (payload ? adopt(payload) : null));
    }
    return boot;
}

export async function shellAccessToken(serverUrl: string): Promise<string | null> {
    if (!isShellHost()) {
        return null;
    }

    const payload = await requestToken(serverUrl);

    // Only a refresh token the IdP rejected ends the session, so an
    // unanswered shell is retried.
    if (!payload) {
        throw new TypeError('The plaat.fm shell did not answer the token request');
    }

    const session = await adopt(payload, serverUrl);
    if (!session) {
        throw new TypeError('The plaat.fm shell returned no access token');
    }

    return session.accessToken;
}
