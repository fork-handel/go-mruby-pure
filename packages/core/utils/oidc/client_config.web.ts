import * as AuthSession from 'expo-auth-session';

import {CLIENT_ID, DESKTOP_CLIENT_ID} from '@plaatfm/core/constants';

// The GTK shell injects its own redirect URI before the bundle boots.
const shellRedirectUri = (globalThis as {__plaatRedirectUri?: string}).__plaatRedirectUri;

// `(logged_out)/web-oidc-callback.tsx` is the route this lands on.
export const redirectUri = shellRedirectUri ?? AuthSession.makeRedirectUri({path: 'web-oidc-callback'});

const LOOPBACK = ['localhost', '127.0.0.1', '[::1]'];

/**
 * Dev on a loopback origin uses `plaat-fm-desktop` (registered with
 * `http://localhost:8081/web-oidc-callback` in server/docker/idp.yaml). A
 * deployed web build uses whatever client the server's own web config names.
 */
export async function resolveClientId(serverUrl: string): Promise<string> {
    if (LOOPBACK.includes(globalThis.location?.hostname ?? '')) {
        // Use 'web' client_id to match server config.json client_id "web"
        // and the server's idp.yaml web client. The 'plaat-fm-desktop' client
        // is registered but refresh token grant may not be supported in all contexts.
        return 'web';
    }
    try {
        const cfg = await fetch(`${serverUrl}/config.json`).then((r) => r.json());
        return cfg?.openIdConnect?.client_id ?? CLIENT_ID;
    } catch {
        return CLIENT_ID;
    }
}
