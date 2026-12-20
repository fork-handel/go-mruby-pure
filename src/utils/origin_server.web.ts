/**
 * With EXPO_PUBLIC_SERVER_IS_ORIGIN=1 at build time (set on the plaat-fm-web
 * Nix output), the bundle is served by the server it signs in to, so "Sign in"
 * uses this page's origin instead of asking for a server.
 */
export function getOriginServerUrl(): string | undefined {
    return process.env.EXPO_PUBLIC_SERVER_IS_ORIGIN === '1' ? location.origin : undefined;
}
