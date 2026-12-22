// OIDC against the server's IdP (OpenCloud's Lico, or whatever IdP the server
// is configured with). This is the one step that differs from
// mattermost-mobile: Mattermost servers broker SSO themselves
// (`/oauth/openid/mobile_login` + `exchangeSsoLoginCode`), OpenCloud has no
// such endpoints -- its own iOS/Android/desktop clients are registered with
// the IdP as native public clients and use authorization code + PKCE, with a
// refresh token (`offline_access`) because access tokens live 5 minutes.
//
// So this module plays the part of mattermost's `screens/sso/
// sso_authentication.tsx` (obtain a bearer token); everything after it goes
// through the same `actions/remote/session.ts` `ssoLogin` pipeline.
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {Platform} from 'react-native';

import {WEB_OIDC_CALLBACK} from '@plaatfm/core/constants/screens';
import {redirectUri, resolveClientId} from '@plaatfm/core/utils/oidc/client_config';

export type OidcTokens = {
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
    clientId: string;
};

export class OidcCancelledError extends Error {
    constructor() {
        super('The sign-in window closed before sign-in finished.');
        this.name = 'OidcCancelledError';
    }
}

// A sign-in that is still open after this is abandoned: the popup is closed and
// the user is told, rather than left looking at a spinner.
const SIGN_IN_TIMEOUT_MS = 5 * 60 * 1000;

const SCOPES = ['openid', 'profile', 'email', 'offline_access'];

const hostOf = (url: string) => {
    try {
        return new URL(url).host;
    } catch {
        return url;
    }
};

const discoveryCache = new Map<string, Promise<AuthSession.DiscoveryDocument>>();

/** `${serverUrl}/.well-known/openid-configuration`, which OpenCloud's proxy serves. */
export function discover(serverUrl: string): Promise<AuthSession.DiscoveryDocument> {
    let pending = discoveryCache.get(serverUrl);
    if (!pending) {
        pending = AuthSession.fetchDiscoveryAsync(serverUrl).catch((error: unknown) => {
            // `fetch` reports an unreachable host (refused, DNS, offline, CORS)
            // or a rejected self-signed cert only as "Failed to fetch" in the
            // browser; say which server and give the common local-dev causes
            // (linux's libsoup path can distinguish TLS errors and show a cert
            // trust dialog, but web fetch cannot).
            if (error instanceof TypeError) {
                throw new Error(
                    `Could not connect to ${hostOf(serverUrl)}. Check that the server is running. ` +
                        `If it uses a self-signed HTTPS certificate, open ${serverUrl} in your browser and trust the certificate, then try again.`,
                );
            }
            throw error;
        });
        pending.catch(() => discoveryCache.delete(serverUrl));
        discoveryCache.set(serverUrl, pending);
    }
    return pending;
}

const toTokens = (t: AuthSession.TokenResponse, clientId: string, previousRefreshToken?: string): OidcTokens => ({
    accessToken: t.accessToken,

    // Rotating IdPs issue a new refresh token; others keep the old one valid.
    refreshToken: t.refreshToken ?? previousRefreshToken,
    expiresAt: Date.now() + (t.expiresIn ?? 300) * 1000,
    clientId,
});

/** Interactive sign-in: system browser (native) or popup (web), PKCE code flow. */
export async function authorize(serverUrl: string): Promise<OidcTokens> {
    const [discovery, clientId] = await Promise.all([discover(serverUrl), resolveClientId(serverUrl)]);

    const request = new AuthSession.AuthRequest({
        clientId,
        redirectUri,
        responseType: AuthSession.ResponseType.Code,
        scopes: SCOPES,
        usePKCE: true,
    });

    // Android: open the sign-in custom tab in the app's own task rather than a new one, so
    // it is part of the app (no separate recents entry) and the app stays the foreground app.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
            void WebBrowser.dismissBrowser();
            reject(new Error('Sign-in timed out. Try again.'));
        }, SIGN_IN_TIMEOUT_MS);
    });
    let result;
    try {
        result = await Promise.race([request.promptAsync(discovery, {createTask: false}), timeout]);
    } finally {
        clearTimeout(timer);
    }
    if (result.type !== 'success') {
        void WebBrowser.dismissBrowser();
        if (result.type === 'error') {
            throw new Error(result.error?.description || result.error?.message || 'Sign-in failed');
        }
        throw new OidcCancelledError();
    }

    const tokens = await AuthSession.exchangeCodeAsync(
        {
            clientId,
            code: result.params.code,
            redirectUri,
            extraParams: {code_verifier: request.codeVerifier!},
        },
        discovery,
    );

    return toTokens(tokens, clientId);
}

/**
 * New access token from the refresh token. No scopes: Lico then re-grants
 * everything already approved.
 */
export async function refresh(serverUrl: string, clientId: string, refreshToken: string): Promise<OidcTokens> {
    const discovery = await discover(serverUrl);
    return toTokens(await AuthSession.refreshAsync({clientId, refreshToken}, discovery), clientId, refreshToken);
}

/** OAuth errors that say the IdP is unwell, not that the token is bad (RFC 6749 5.2, 4.1.2.1). */
const IDP_UNAVAILABLE = ['server_error', 'temporarily_unavailable'];

/**
 * Whether the IdP itself refused the refresh token. Anything else (offline, a
 * proxy's 404 or 502 page, an IdP that is restarting) says nothing about the
 * session and is worth retrying.
 */
export function isRefreshTokenRejected(error: unknown) {
    return error instanceof AuthSession.TokenError && !IDP_UNAVAILABLE.includes(error.code);
}

/**
 * OpenCloud's IdP answers `invalid_grant: user not found` both for a deleted
 * user and whenever its user lookup fails (its LDAP is restarting, say), so
 * this one refusal is only believed once it keeps coming back.
 */
export function isUserLookupFailure(error: unknown) {
    return error instanceof AuthSession.TokenError && error.description === 'user not found';
}

/**
 * Whether this page is the sign-in popup the IdP redirected back. It shares the
 * opener's IndexedDB, so it must not open the databases: finding the opener's
 * new one still empty, it would delete it.
 */
export function isSignInRedirect() {
    return Platform.OS === 'web' && globalThis.location?.pathname === `/${WEB_OIDC_CALLBACK}`;
}

/**
 * On web the IdP redirects the popup back to `web-oidc-callback`; this hands
 * the result to the opener's pending `promptAsync` and closes the popup.
 */
export function completeRedirect(): {ok: true} | {ok: false; message: string} {
    // Without an opener `maybeCompleteAuthSession` posts the code to the popup
    // itself and reports success, so nothing would ever complete.
    if (!globalThis.opener) {
        return {ok: false, message: 'This window lost its connection to the app, so sign-in could not be completed.'};
    }
    const result = WebBrowser.maybeCompleteAuthSession();
    return result.type === 'success' ? {ok: true} : {ok: false, message: result.message};
}
