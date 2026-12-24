import * as AuthSession from 'expo-auth-session';

const shellRedirectUri = (globalThis as {__plaatRedirectUri?: string}).__plaatRedirectUri;

export const redirectUri = shellRedirectUri ?? AuthSession.makeRedirectUri({path: 'web-oidc-callback'});

export async function resolveClientId(_serverUrl: string): Promise<string> {
    return 'linux';
}
