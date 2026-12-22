import {useLocalSearchParams} from 'expo-router';
import AppLoadingSpinner from '@/components/AppLoadingSpinner';
import PlainCard from '@/components/PlainCard';
import PlainShell from '@/components/PlainShell';
import {completeRedirect} from '@plaatfm/core/utils/oidc';

// Runs when the IdP redirects the sign-in popup here: hands the code to the
// opener's pending `promptAsync` (`@plaatfm/core/utils/oidc` `authorize`) and closes the popup.
completeRedirect();

/**
 * Port of web-runtime/src/pages/oidcCallback.vue: `expo-auth-session`'s
 * `WebBrowser.maybeCompleteAuthSession()` (`completeRedirect` in utils/oidc) closes this tab
 * itself once the IdP redirects back with a token, so this only ever renders
 * long enough to show an error, or the loading spinner while that happens.
 */
export default function WebOidcCallback() {
    const {error} = useLocalSearchParams<{error?: string}>();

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
