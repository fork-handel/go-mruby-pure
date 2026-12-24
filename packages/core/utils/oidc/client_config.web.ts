import * as AuthSession from 'expo-auth-session';

export const redirectUri = AuthSession.makeRedirectUri({path: 'web-oidc-callback'});

export async function resolveClientId(_serverUrl: string): Promise<string> {
    return 'web';
}
