import {Stack} from 'expo-router';
import {useEffect, useState} from 'react';

import {AppDatabaseProvider} from '@/database/components';
import {initTasksSession} from '@/init/tasks';
import {Launch, Notice} from '@/lib/wopi';

export const unstable_settings = {anchor: '(screen)'};

/**
 * Tasks is one launch: establish the Vikunja session once (registers the
 * client + opens the user's database), then screens/dialogs read via
 * queries and write via commands against that dbKey.
 */
export default function TasksLayout() {
    return <Launch>{(store) => <TasksSession token={store.token} origin={store.postMessageOrigin} />}</Launch>;
}

function TasksSession({token, origin}: {token: string; origin?: string}) {
    const [dbKey, setDbKey] = useState<string>();
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        initTasksSession(token, origin)
            .then((key) => {
                if (active) setDbKey(key);
            })
            .catch((e: unknown) => {
                if (active) setError(e instanceof Error ? e.message : String(e));
            });
        return () => {
            active = false;
        };
    }, [token, origin]);

    if (error) return <Notice title='Tasks' description={error} />;
    if (!dbKey) return null;

    return (
        <AppDatabaseProvider dbKey={dbKey}>
            <Stack screenOptions={{headerShown: false}}>
                <Stack.Screen name='(screen)' />
                <Stack.Screen name='(dialog)' options={{presentation: 'transparentModal', animation: 'fade'}} />
            </Stack>
        </AppDatabaseProvider>
    );
}
