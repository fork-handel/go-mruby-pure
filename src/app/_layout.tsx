// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import '@plaatfm/ui/global.css';

import {useReactNavigationDevTools} from '@dev-plugins/react-navigation';
import {Stack, useNavigationContainerRef} from 'expo-router';
import {DarkTheme, ThemeProvider} from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import {useEffect, useMemo, useState} from 'react';
import {Platform, StyleSheet} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {KeyboardProvider} from 'react-native-keyboard-controller';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import ExtensionProvider from '@plaatfm/extension-system/ExtensionProvider';
import {loadExtensions} from '@/extensions/load';
import {loadRegularApps} from '@plaatfm/extension-system/external-apps/loadRegularApps';
import {BRAND_GROUND, BRAND_ON_GROUND, BRAND_RUST} from '@/constants';
import {startFileProviderSync} from '@/managers/file_provider';
import {NavigationStore} from '@/store/navigation_store';
import {isSignInRedirect} from '@/utils/oidc';
import {cleanup, initialize} from '@/init/app';

startFileProviderSync();

const styles = StyleSheet.create({
    gestureHandlerRootView: {
        flex: 1,
    },
});

const navigationTheme: typeof DarkTheme = {
    ...DarkTheme,
    colors: {
        ...DarkTheme.colors,
        background: BRAND_GROUND,
        card: '#0e1215',
        text: BRAND_ON_GROUND,
        border: '#2e363e',
        primary: BRAND_RUST,
        notification: BRAND_RUST,
    },
};

SplashScreen.setOptions({fade: true});
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
    const [appReady, setAppReady] = useState(false);
    const navigationRef = useNavigationContainerRef();
    useReactNavigationDevTools(navigationRef as unknown as Parameters<typeof useReactNavigationDevTools>[0]);

    useEffect(() => {
        if (isSignInRedirect()) {
            setAppReady(true);
            return undefined;
        }

        async function initializeApp() {
            try {
                await initialize();
            } catch {
                // Still show UI with error state.
            } finally {
                setAppReady(true);
            }
        }

        initializeApp();

        return () => {
            cleanup();
        };
    }, []);

    useEffect(() => {
        if (appReady) {
            SplashScreen.hideAsync();
        }
    }, [appReady]);

    // Track navigation state changes (mattermost-mobile app/routes/_layout.tsx).
    useEffect(() => {
        const handleStateChange = () => {
            const state = navigationRef.getRootState();
            NavigationStore.updateFromNavigationState(state);
        };

        // Wait for navigation to be ready, then set up listeners
        const setupNavigation = () => {
            if (navigationRef.isReady()) {
                // Subscribe to navigation state changes
                const unsubscribe = navigationRef.addListener('state', handleStateChange);

                // Get initial state
                handleStateChange();

                return unsubscribe;
            }
            return undefined;
        };

        // Try to set up immediately if ready
        let unsubscribe = setupNavigation();

        // If not ready, wait for the 'state' event which will fire once ready
        if (!unsubscribe) {
            const readyUnsubscribe = navigationRef.addListener('state', () => {
                if (!unsubscribe && navigationRef.isReady()) {
                    unsubscribe = setupNavigation();
                    readyUnsubscribe();
                }
            });

            return () => {
                readyUnsubscribe();
                unsubscribe?.();
            };
        }

        return unsubscribe;
    }, [navigationRef]);

    const stackScreenOptions = useMemo(
        () => ({
            headerShown: false,
            animation: 'none' as const,
            contentStyle: {backgroundColor: navigationTheme.colors.background},
            ...Platform.select({
                android: {
                    statusBarBackgroundColor: navigationTheme.colors.card,
                    statusBarTranslucent: true,
                    statusBarStyle: 'light' as const,
                },
            }),
        }),
        [],
    );

    if (!appReady) {
        return null;
    }

    return (
        <GestureHandlerRootView style={styles.gestureHandlerRootView}>
            <SafeAreaProvider>
                <ThemeProvider value={navigationTheme}>
                    <KeyboardProvider
                        statusBarTranslucent={true}
                        navigationBarTranslucent={true}
                        preserveEdgeToEdge={true}
                        preload={true}
                    >
                        <ExtensionProvider
                            fallback={null}
                            loadInternal={loadExtensions}
                            loadExternalApps={() => loadRegularApps()}
                        >
                            <Stack screenOptions={stackScreenOptions}>
                                <Stack.Screen name='(logged_out)' />
                                <Stack.Screen name='(logged_in)' />
                                <Stack.Screen name='webfinger' />
                                <Stack.Screen name='o/[token]/[...driveAliasAndItem]' />
                                <Stack.Screen name='s/[token]/[...driveAliasAndItem]' />
                                <Stack.Screen name='+not-found' />
                            </Stack>
                        </ExtensionProvider>
                    </KeyboardProvider>
                </ThemeProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}
