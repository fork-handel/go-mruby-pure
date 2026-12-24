import * as AuthSession from 'expo-auth-session';

import {CLIENT_ID} from '@plaatfm/core/constants';

export const redirectUri = AuthSession.makeRedirectUri({scheme: 'acme', path: 'oidc-callback'});

export async function resolveClientId(_serverUrl: string): Promise<string> {
    return CLIENT_ID;
}
