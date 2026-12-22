import * as Clipboard from 'expo-clipboard';
import {useCallback, useEffect, useRef, useState} from 'react';

import {ssoLoginWithOidcTokens} from '@plaatfm/core/commands/remote/session';
import AuthView from '@/screens/logged_out/AuthView';
import {Screens} from '@plaatfm/core/constants';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {OidcCancelledError, authorize} from '@plaatfm/core/utils/oidc';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';

type Mode = 'waiting' | 'completing' | 'error';
type Params = {redirectUrl?: string; server?: string};

const displayNameFor = (serverUrl: string) => {
    try {
        return new URL(serverUrl).host;
    } catch {
        return serverUrl;
    }
};

/**
 * mattermost-mobile's `(unauthenticated)/sso.tsx`: the OIDC wait screen is a
 * route, and the route drives the sign-in attempt. The server URL travels in
 * the route params, exactly as mattermost's server screen hands it on.
 */
export default function SsoRoute() {
    const {redirectUrl, server} = usePropsFromParams<Params>();
    const [mode, setMode] = useState<Mode>('waiting');
    const [error, setError] = useState<string | null>(null);
    const [signingIn, setSigningIn] = useState(false);
    const started = useRef(false);

    const run = useCallback(async () => {
        setError(null);
        setMode('waiting');
        const serverUrl = server?.replace(/\/+$/, '');
        if (!serverUrl) {
            setError('Choose a server first.');
            setMode('error');
            return;
        }

        const pass = redirectUrl ? {redirectUrl} : undefined;
        setSigningIn(true);
        try {
            let tokens;
            try {
                tokens = await authorize(serverUrl);
            } catch (e) {
                if (e instanceof OidcCancelledError) {
                    navigateToScreen(Screens.SERVER, {server: serverUrl, ...pass}, true);
                    return;
                }
                throw e;
            }

            const {error: loginError, failed} = await ssoLoginWithOidcTokens(
                serverUrl,
                displayNameFor(serverUrl),
                tokens,
            );
            if (failed) {
                throw loginError instanceof Error ? loginError : new Error('Sign-in failed.');
            }
            navigateToScreen(Screens.SUCCESS, pass, true);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Sign-in failed.');
            setMode('error');
        } finally {
            setSigningIn(false);
        }
    }, [redirectUrl, server]);

    useEffect(() => {
        if (started.current) return;
        started.current = true;
        void run();
    }, [run]);

    useEffect(() => {
        if (mode === 'error') return;
        setMode(signingIn ? 'waiting' : 'completing');
    }, [signingIn, mode]);

    const onCopyLink = async () => {
        try {
            await Clipboard.setStringAsync('Open the sign-in page in your browser to continue.');
        } catch {
            // ignore
        }
    };

    return (
        <AuthView
            mode={mode}
            signingIn={signingIn}
            errorMessage={error}
            onCancel={() => navigateToScreen(Screens.SERVER, {server, ...(redirectUrl ? {redirectUrl} : {})}, true)}
            onRetry={() => void run()}
            onCopyLink={() => void onCopyLink()}
        />
    );
}
