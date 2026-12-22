import {useLocalSearchParams} from 'expo-router';
import {useEffect} from 'react';
import AppLoadingSpinner from '@/components/AppLoadingSpinner';
import PlainCard from '@/components/PlainCard';
import PlainShell from '@/components/PlainShell';
import {completeRedirect} from '@plaatfm/core/utils/oidc';

// Runs when the IdP redirects the sign-in popup here: hands the code to the
// opener's pending `promptAsync` (`@plaatfm/core/utils/oidc` `authorize`) and closes the popup.
const completion = completeRedirect();

// A popup that could not hand the code back has nothing left to do.
const CLOSE_AFTER_MS = 5000;

/**
 * Port of web-runtime/src/pages/oidcCallback.vue: `expo-auth-session`'s
 * `WebBrowser.maybeCompleteAuthSession()` (`completeRedirect` in utils/oidc) closes this tab
 * itself once the IdP redirects back with a token, so this only ever renders
 * long enough to show an error, or the loading spinner while that happens.
 */
export default function WebOidcCallback() {
    const {error} = useLocalSearchParams<{error?: string}>();
    const failure = completion.ok ? undefined : completion.message;

    useEffect(() => {
        if (!failure) return;
        const timer = setTimeout(() => window.close(), CLOSE_AFTER_MS);
        return () => clearTimeout(timer);
    }, [failure]);

    if (failure) {
        return (
            <PlainShell title='Sign-in failed'>
                <PlainCard
                    title='Sign-in failed'
                    description={`${failure} This window will close.`}
                    icon='triangle-alert'
                >
                    {null}
                </PlainCard>
            </PlainShell>
        );
    }

    if (error) {
        return (
            <PlainShell title='Authentication failed'>
                <PlainCard
                    title='Authentication failed'
                    description='Please contact the administrator if this error persists.'
                    icon='triangle-alert'
                >
                    {null}
                </PlainCard>
            </PlainShell>
        );
    }

    return <AppLoadingSpinner />;
}
