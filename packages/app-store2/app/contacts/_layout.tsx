import {Stack} from 'expo-router';

import {Launch} from '@/lib/wopi';

export const unstable_settings = {anchor: '(screen)'};

/** Contacts is one launch: its screens and dialogs share the launch session (Stalwart JMAP). */
export default function ContactsLayout() {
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
