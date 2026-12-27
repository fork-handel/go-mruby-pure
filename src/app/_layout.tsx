// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import '@plaatfm/ui/global.css';

import {useReactNavigationDevTools} from '@dev-plugins/react-navigation';
import {Stack, useNavigationContainerRef, usePathname} from 'expo-router';
import {PortalHost} from '@rn-primitives/portal';
import {DarkTheme, ThemeProvider} from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import {useEffect, useMemo, useState} from 'react';
import {Platform, StyleSheet, View} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {KeyboardProvider} from 'react-native-keyboard-controller';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import {loadExtensions} from '@/extensions/load';
import {BRAND_GROUND, BRAND_ON_GROUND, BRAND_RUST} from '@plaatfm/core/constants';
import {startFileProviderSync} from '@plaatfm/core/managers/file_provider';
import {startWatchSync} from '@plaatfm/core/managers/watch_sync';
import {NavigationStore} from '@plaatfm/core/store/navigation_store';
import {isSignInRedirect} from '@plaatfm/core/utils/oidc';
import {logDebug, logError} from '@plaatfm/core/utils/log';
import {cleanup, initialize} from '@/init/app';
import {hideBootSplash} from '@/lib/boot_splash';
import {titleForPath} from '@/lib/page_title';
import {setPageTitle} from '@/lib/set_page_title';
import '@/init/actions';
import '@/init/vault';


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
    const pathname = usePathname();
    useReactNavigationDevTools(navigationRef as unknown as Parameters<typeof useReactNavigationDevTools>[0]);

    useEffect(() => {
        if (isSignInRedirect()) {
            setAppReady(true);
            return undefined;
        }

        async function initializeApp() {
            try {
                await initialize();
                startFileProviderSync();
                startWatchSync();
                logDebug('RootLayout: initialize completed');
            } catch (error) {
                logError('RootLayout: initialize failed', error);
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
            hideBootSplash();
        }
    }, [appReady]);

    // The browser tab title follows the route (src/lib/page_title.ts);
    // a screen that knows its own name overrides it via useDocumentTitle.
    useEffect(() => {
        setPageTitle(titleForPath(pathname));
    }, [pathname]);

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

    // Compiled-in extensions register once, before anything renders them.
    const [extensionsReady, setExtensionsReady] = useState(false);
    useEffect(() => {
        logDebug('RootLayout: loading extensions');
        const dispose = loadExtensions();
        logDebug('RootLayout: extensions loaded');
        setExtensionsReady(true);
        return dispose;
    }, []);

    useEffect(() => {
        if (appReady && extensionsReady) {
            logDebug('RootLayout: navigation stack committed');
        }
    }, [appReady, extensionsReady]);

    if (!appReady || !extensionsReady) {
        return null;
    }

    logDebug('RootLayout: rendering navigation stack');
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
                        <Stack screenOptions={stackScreenOptions}>
                            <Stack.Screen name='(logged_out)' />
                            <Stack.Screen name='(logged_in)' />
                            <Stack.Screen name='(public)/webfinger' />
                            <Stack.Screen name='(public)/o/[token]/[...driveAliasAndItem]' />
                            <Stack.Screen name='(public)/s/[token]/[...driveAliasAndItem]' />
                            <Stack.Screen name='+not-found' />
                        </Stack>
                        {/* Popover panels portal here, above the whole navigator stack, so
                            dropdowns opened from dialog routes render on top of the dialog
                            instead of underneath it (the host used to live in HomeShell). */}
                        <View style={StyleSheet.absoluteFill} pointerEvents='box-none'>
                            <PortalHost name='popover' />
                        </View>
                    </KeyboardProvider>
                </ThemeProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}
