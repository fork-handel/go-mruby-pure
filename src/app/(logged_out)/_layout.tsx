import {Redirect, Stack} from 'expo-router';
import {useEffect, useMemo} from 'react';
import {Platform} from 'react-native';

import {Screens} from '@plaatfm/core/constants';
import {useHasCredentials} from '@/hooks/use_has_credentials';

/** The GTK shell's places pane belongs to the app, not to signing in. */
function shellSidebar(sidebar: boolean) {
    (
        globalThis as {webkit?: {messageHandlers?: Record<string, {postMessage(m: string): void}>}}
    ).webkit?.messageHandlers?.plaatShell?.postMessage(JSON.stringify({sidebar}));
}

// mattermost-mobile app/routes/(unauthenticated)/_layout.tsx
export default function AuthLayout() {
    const hasCredentials = useHasCredentials();

    const stackScreenOptions = useMemo(
        () => ({
            headerShown: false,
            animation: 'none' as const,
            headerBackVisible: false,
            freezeOnBlur: true,
            headerTransparent: true,
            headerBackButtonMenuEnabled: false,
            ...Platform.select({android: {statusBarTranslucent: true}}),
        }),
        [],
    );

    useEffect(() => {
        shellSidebar(false);
        return () => shellSidebar(true);
    }, []);

    // Redirect to authenticated if has credentials
    if (hasCredentials) {
        return <Redirect href='/(logged_in)/(home)' />;
    }

    return (
        <Stack screenOptions={stackScreenOptions}>
            <Stack.Screen name={Screens.CHOOSER} />
            <Stack.Screen name={Screens.SERVER} />
            <Stack.Screen name={Screens.SSO} />
            <Stack.Screen name={Screens.SUCCESS} />
        </Stack>
    );
}
