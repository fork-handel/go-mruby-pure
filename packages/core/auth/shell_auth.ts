// The GTK shell owns sign-in on the desktop: it runs the browser + loopback
// OAuth flow, stores the refresh token, and hands the webview short-lived
// access tokens. Everywhere else (web, iOS, Android) there is no shell, so the
// app's own OIDC flow in `@plaatfm/core/utils/oidc` is used instead.
//
// `shell_auth.gtk.ts` is the GTK implementation; Metro picks it when the
// bundle is built with PLAAT_FM_GTK=1.

export type ShellSession = {
    serverUrl: string;
    accessToken: string;
};

/** Whether this page is hosted by the GTK shell's WebKit webview. */
export function isShellHost(): boolean {
    return false;
}

/**
 * Ask the shell for the signed-in session and persist it as this webview's
 * credentials. Resolves to null when there is no shell (or it has no account).
 */
export async function ensureShellSession(): Promise<ShellSession | null> {
    return null;
}

/**
 * A fresh access token from the shell, used by `@plaatfm/core/auth/token_refresh` when the
 * API rejects the current bearer. Null means "no shell, use the OIDC refresh".
 */
export async function shellAccessToken(_serverUrl: string): Promise<string | null> {
    return null;
}
