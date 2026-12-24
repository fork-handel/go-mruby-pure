// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {router} from 'expo-router';
import {
    AppState,
    type AppStateStatus,
    DeviceEventEmitter,
    type EventSubscription,
    type NativeEventSubscription,
    Platform,
} from 'react-native';

import {storeOnboardingViewedValue} from '@plaatfm/core/commands/app/global';
import {cancelAllSessionNotifications, terminateSession} from '@plaatfm/core/commands/local/session';
import {logout, scheduleSessionNotification} from '@plaatfm/core/commands/remote/session';
import {Events, Launch} from '@plaatfm/core/constants';
import {getDefaultThemeByAppearance} from '@plaatfm/core/utils/theme/default';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getAllServerCredentials} from '@plaatfm/core/utils/credentials';
import {determineRouteFromLaunchProps} from '@plaatfm/core/auth/launch';
import SecurityManager from '@plaatfm/core/managers/security_manager';
import SessionAttributesManager from '@plaatfm/core/managers/session_attributes_manager';
import {getAllServers, getServerDisplayName} from '@plaatfm/core/queries/app/servers';
import {propsToParams} from '@plaatfm/core/utils/route_params';
import EphemeralStore from '@plaatfm/core/store/ephemeral_store';
import {removeAbilities} from '@plaatfm/core/store/abilities_store';
import {removeNotifications} from '@plaatfm/core/store/notifications_store';
import {isMainActivity} from '@plaatfm/core/utils/helpers';
import {logDebug, logError} from '@plaatfm/core/utils/log';

import type {LaunchType} from '@plaatfm/core/types/launch';

type LogoutCallbackArg = {
    serverUrl: string;
    removeServer: boolean;
    auditEventId?: string;
};

export class SessionManagerSingleton {
    private previousAppState: AppStateStatus;
    private scheduling = false;
    private terminatingSessionUrl = new Set<string>();
    private appStateChangeListener: NativeEventSubscription | undefined;
    private appStateBlurListener: NativeEventSubscription | undefined;
    private appStateFocusListener: NativeEventSubscription | undefined;
    private serverLogoutListener: EventSubscription | undefined;
    private sessionExpiredListener: EventSubscription | undefined;

    constructor() {
        if (Platform.OS === 'android') {
            this.appStateBlurListener = AppState.addEventListener('blur', () => {
                this.onAppStateChange('inactive');
            });
            this.appStateFocusListener = AppState.addEventListener('focus', () => {
                this.onAppStateChange('active');
            });
        } else {
            this.appStateChangeListener = AppState.addEventListener('change', this.onAppStateChange);
        }

        this.serverLogoutListener = DeviceEventEmitter.addListener(Events.SERVER_LOGOUT, this.onLogout);
        this.sessionExpiredListener = DeviceEventEmitter.addListener(Events.SESSION_EXPIRED, this.onSessionExpired);

        this.previousAppState = AppState.currentState as AppStateStatus;
    }

    init() {
        logDebug('SessionManager: Initializing');
        cancelAllSessionNotifications();
    }

    cleanup() {
        this.appStateChangeListener?.remove();
        this.appStateBlurListener?.remove();
        this.appStateFocusListener?.remove();
        this.serverLogoutListener?.remove();
        this.sessionExpiredListener?.remove();
    }

    private scheduleAllSessionNotifications = async () => {
        if (!this.scheduling) {
            this.scheduling = true;
            const serverCredentials = await getAllServerCredentials();
            const promises: Array<Promise<{error: unknown} | {error?: undefined}>> = [];
            for (const {serverUrl} of serverCredentials) {
                promises.push(scheduleSessionNotification(serverUrl));
            }

            await Promise.all(promises);
            this.scheduling = false;
        }
    };

    private onAppStateChange = async (appState: AppStateStatus) => {
        if (appState === this.previousAppState || !isMainActivity()) {
            return;
        }

        this.previousAppState = appState;
        switch (appState) {
            case 'active':
                setTimeout(cancelAllSessionNotifications, 750);
                break;
            case 'inactive':
                this.scheduleAllSessionNotifications();
                break;
        }
    };

    private onLogout = async ({serverUrl, removeServer, auditEventId}: LogoutCallbackArg) => {
        logDebug('SessionManager.onLogout', serverUrl, removeServer);
        if (this.terminatingSessionUrl.has(serverUrl)) {
            return;
        }
        try {
            this.terminatingSessionUrl.add(serverUrl);

            const activeServerUrl = await DatabaseManager.getActiveServerUrl();
            const activeServerDisplayName = await DatabaseManager.getActiveServerDisplayName();

            const result = await terminateSession(serverUrl, removeServer);
            await this.recordSessionWipeOutcome(serverUrl, auditEventId, result);
            SecurityManager.removeServer(serverUrl);
            SessionAttributesManager.removeServer(serverUrl);
            removeAbilities(serverUrl);
            removeNotifications(serverUrl);

            if (activeServerUrl === serverUrl && !EphemeralStore.isSilentLogout(serverUrl)) {
                let launchType: LaunchType = Launch.AddServer;
                if (!Object.keys(DatabaseManager.serverDatabases).length) {
                    EphemeralStore.setTheme(getDefaultThemeByAppearance());
                    launchType = Launch.Normal;
                }

                const servers = await getAllServers();
                if (!servers.length) {
                    await storeOnboardingViewedValue(false);
                }
                const launchRoute = await determineRouteFromLaunchProps({
                    launchType,
                    serverUrl,
                    displayName: activeServerDisplayName,
                });

                requestAnimationFrame(() => {
                    router.replace({pathname: launchRoute.route, params: propsToParams(launchRoute.params)} as never);
                });
            }
        } finally {
            EphemeralStore.clearSilentLogout(serverUrl);
            this.terminatingSessionUrl.delete(serverUrl);
        }
    };

    // Mattermost attaches a failure to an ephemeral-mode audit event and
    // flushes that queue here. This app has no such queue; preserve the same
    // awaited outcome step and report any failed wipe operations.
    private recordSessionWipeOutcome = async (
        serverUrl: string,
        auditEventId: string | undefined,
        result: Awaited<ReturnType<typeof terminateSession>>,
    ) => {
        if (result.error) {
            const reason = result.error.map(({operation}) => operation).join(', ');
            logError('SessionManager.recordSessionWipeOutcome', serverUrl, auditEventId, reason);
        }
    };

    private onSessionExpired = async (serverUrl: string) => {
        logDebug('SessionManager.onSessionExpired', serverUrl);
        this.terminatingSessionUrl.add(serverUrl);

        try {
            // Match Mattermost's expiry flow: logout, terminate, remove manager
            // state, then determine the next route from the remaining session.
            await logout(serverUrl, undefined, {skipServerLogout: true, skipEvents: true});

            const termination = await terminateSession(serverUrl, false);
            if (termination?.error) {
                logError('SessionManager.onSessionExpired: terminateSession failed', termination.error);
            }
            SecurityManager.removeServer(serverUrl);
            SessionAttributesManager.removeServer(serverUrl);

            removeAbilities(serverUrl);
            removeNotifications(serverUrl);
            const activeServerUrl = await DatabaseManager.getActiveServerUrl();
            const serverDisplayName = await getServerDisplayName(serverUrl);
            const launchRoute = await determineRouteFromLaunchProps({
                launchType: Launch.Normal,
                serverUrl,
                displayName: serverDisplayName,
            });
            router.replace({pathname: launchRoute.route, params: propsToParams(launchRoute.params)} as never);
            if (!activeServerUrl) {
                EphemeralStore.setTheme(getDefaultThemeByAppearance());
            }
        } finally {
            this.terminatingSessionUrl.delete(serverUrl);
        }
    };
}

const SessionManager = new SessionManagerSingleton();
export default SessionManager;
