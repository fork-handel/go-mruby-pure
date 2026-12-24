import {Stack} from 'expo-router';

import {Launch} from '@/lib/wopi';

export const unstable_settings = {anchor: '(screen)'};

/** Todo is one launch: its screens and dialogs share the launch session. */
export default function TodoLayout() {
    return (
        <Launch>
            {() => (
                <Stack screenOptions={{headerShown: false}}>
                    <Stack.Screen name='(screen)' />
                    <Stack.Screen name='(dialog)' options={{presentation: 'transparentModal', animation: 'fade'}} />
                </Stack>
            )}
        </Launch>
    );
}
