import * as AuthSession from 'expo-auth-session';

import {CLIENT_ID} from '@plaatfm/core/constants';

// Native (iOS/Android): a per-platform public client, redirecting to the app's
// custom scheme (app.json `scheme`). `client_config.web.ts` covers web/GTK.
export const redirectUri = AuthSession.makeRedirectUri({scheme: 'acme', path: 'oidc-callback'});

export async function resolveClientId(_serverUrl: string): Promise<string> {
    return CLIENT_ID;
}
