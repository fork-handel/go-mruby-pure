import {useEffect, useMemo, useState} from 'react';
import {useColorScheme} from 'react-native';
import {Stack} from 'expo-router';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import {MatrixProvider, MatrixUiProvider} from 'react-native-matrix';
import type {SessionCredentials} from 'react-native-matrix';

import {getChatSyncStorage} from '@/commands/local/chat';
import {adapters} from '@/client/chat/adapters';
import {login} from '@/client/chat/login';
import {Launch, Notice} from '@/lib/wopi';
import {StartScreen} from '@/screens/chat/StartScreen';
import {chatTheme} from '@/lib/chat/theme';

import type {Store} from '@/lib/wopi';

export const unstable_settings = {anchor: '(screen)'};

/**
 * Chat is one launch: sign in with the launch token, let the user choose
 * encryption once (StartScreen), then provide the Matrix session to every
 * screen/dialog route under it.
 */
export default function ChatLayout() {
    return <Launch>{(store) => <ChatSession store={store} />}</Launch>;
}

function ChatSession({store}: {store: Store}) {
    const dark = useColorScheme() === 'dark';
    const [credentials, setCredentials] = useState<SessionCredentials>();
    const [error, setError] = useState('');
    // Undefined until the user has chosen; then whether the session starts encrypted.
    const [encrypted, setEncrypted] = useState<boolean>();
    const syncStorage = useMemo(() => getChatSyncStorage(), []);

    useEffect(() => {
        login(store.token)
            .then(setCredentials)
            .catch((e: Error) => setError(e.message));
    }, [store.token]);

    if (error) return <Notice title='Chat is unavailable' description={error} />;
    if (!credentials) {
        return (
            <AdwStatusPage title='Signing in…'>
                <AdwSpinner />
            </AdwStatusPage>
        );
    }
    if (encrypted === undefined) {
        return <StartScreen userId={credentials.userId} onStart={setEncrypted} />;
    }

    return (
        <MatrixUiProvider theme={chatTheme(dark)} locale={navigator.language}>
            <MatrixProvider
                credentials={credentials}
                adapters={adapters}
                syncStorage={syncStorage}
                syncPersistence={{
                    key: `react-native-matrix:sync:${credentials.userId}`,
                }}
                crypto={encrypted ? {enabled: true} : undefined}
                fallback={
                    <AdwStatusPage title='Syncing…'>
                        <AdwSpinner />
                    </AdwStatusPage>
                }
                onError={(e) => console.warn('[matrix]', e.message)}
            >
                <Stack screenOptions={{headerShown: false}}>
                    <Stack.Screen name='(screen)' />
                    <Stack.Screen name='(dialog)' options={{presentation: 'transparentModal', animation: 'fade'}} />
                </Stack>
            </MatrixProvider>
        </MatrixUiProvider>
    );
}
