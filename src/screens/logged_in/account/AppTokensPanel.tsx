import {useEffect, useState} from 'react';
import {useIsFocused} from 'expo-router';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AppTokens, {type AppToken} from '@/screens/logged_in/account/AppTokens';
import {useServerUrl} from '@plaatfm/core/context/server';
import {deleteAppToken, fetchAppTokens} from '@plaatfm/core/commands/remote/app_token';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';
import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';

function isNotFound(error: unknown) {
    return (
        typeof error === 'object' &&
        error !== null &&
        'status_code' in error &&
        (error as {status_code?: number}).status_code === 404
    );
}

export default function AppTokensPanel() {
    const serverUrl = useServerUrl();
    const [tokens, setTokens] = useState<AppToken[]>([]);
    const [loading, setLoading] = useState(true);
    const [authAppServiceDisabled, setAuthAppServiceDisabled] = useState(false);

    const focused = useIsFocused();

    useEffect(() => {
        if (!focused) return;
        if (!serverUrl) {
            setLoading(false);
            return;
        }
        let cancelled = false;
        fetchAppTokens(serverUrl)
            .then(({tokens: result, error}) => {
                if (cancelled) {
                    return;
                }
                if (error) {
                    if (isNotFound(error)) {
                        setAuthAppServiceDisabled(true);
                    }
                    return;
                }
                setTokens(result ?? []);
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [serverUrl, focused]);

    if (loading) {
        return (
            <GtkScrolledWindow className='flex-1'>
                <GtkBox className='w-full max-w-[760px] flex-1 gap-6 self-center px-4 pb-10 pt-4'>
                    <AdwPreferencesGroup title='App tokens'>
                        <AdwActionRow title='Loading app tokens…' />
                    </AdwPreferencesGroup>
                </GtkBox>
            </GtkScrolledWindow>
        );
    }

    return (
        <AppTokens
            tokens={tokens}
            authAppServiceDisabled={authAppServiceDisabled}
            onCreate={() => navigateToScreen(Screens.CREATE_APP_TOKEN)}
            onDelete={async (token) => {
                if (!serverUrl) {
                    return;
                }
                const {error} = await deleteAppToken(serverUrl, token.token);
                if (error) throw error;
                setTokens((ts) => ts.filter((t) => t.token !== token.token));
            }}
        />
    );
}
