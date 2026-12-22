// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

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
import {navigateToPath} from '@plaatfm/core/utils/navigation';
import EphemeralStore from '@plaatfm/core/store/ephemeral_store';
import {removeAbilities} from '@plaatfm/core/store/abilities_store';
import {removeNotifications} from '@plaatfm/core/store/notifications_store';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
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

        this.previousAppState = (AppState.currentState ?? 'active') as AppStateStatus;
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
            try {
                const serverCredentials = await getAllServerCredentials();
                const promises: Array<Promise<{error: unknown} | {error?: undefined}>> = [];
                for (const {serverUrl} of serverCredentials) {
                    promises.push(scheduleSessionNotification(serverUrl));
                }
                await Promise.all(promises);
            } finally {
                this.scheduling = false;
            }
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

    private onLogout = async ({serverUrl, removeServer}: LogoutCallbackArg) => {
        if (this.terminatingSessionUrl.has(serverUrl)) {
            return;
        }
        try {
            this.terminatingSessionUrl.add(serverUrl);

            const activeServerUrl = await DatabaseManager.getActiveServerUrl();
            const activeServerDisplayName = (activeServerUrl ? await getServerDisplayName(activeServerUrl) : '') || '';

            const termination = await terminateSession(serverUrl, removeServer);
            if (termination?.error) {
                // `terminateSession` collects per-operation failures instead
                // of throwing; surface them rather than navigating on a
                // half-terminated session as if nothing failed (spec 10.5).
                logError('SessionManager.onLogout: terminateSession failed', termination.error);
            }
            SecurityManager.removeServer(serverUrl);
            SessionAttributesManager.removeServer(serverUrl);

            if (activeServerUrl === serverUrl && !EphemeralStore.isSilentLogout(serverUrl)) {
                removeAbilities(serverUrl);
                removeNotifications(serverUrl);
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
                    navigateToPath(launchRoute.route, launchRoute.params, true);
                });
            }
        } catch (error) {
            logError('SessionManager.onLogout', getFullErrorMessage(error));
        } finally {
            EphemeralStore.clearSilentLogout(serverUrl);
            this.terminatingSessionUrl.delete(serverUrl);
        }
    };

    private onSessionExpired = async (serverUrl: string) => {
        if (this.terminatingSessionUrl.has(serverUrl)) {
            return;
        }

        this.terminatingSessionUrl.add(serverUrl);

        try {
            const activeServerUrl = await DatabaseManager.getActiveServerUrl();
            const serverDisplayName = await getServerDisplayName(serverUrl);

            await logout(serverUrl, undefined, {skipServerLogout: true, skipEvents: true});

            const termination = await terminateSession(serverUrl, false);
            if (termination?.error) {
                logError('SessionManager.onSessionExpired: terminateSession failed', termination.error);
            }
            SecurityManager.removeServer(serverUrl);
            SessionAttributesManager.removeServer(serverUrl);

            // Only interrupt the user when the expired session was the one they
            // were on. A background server expiring should be cleaned up silently.
            if (activeServerUrl === serverUrl) {
                removeAbilities(serverUrl);
                removeNotifications(serverUrl);
                const launchRoute = await determineRouteFromLaunchProps({
                    launchType: Launch.Normal,
                    serverUrl,
                    displayName: serverDisplayName,
                });
                navigateToPath(launchRoute.route, launchRoute.params, true);
                EphemeralStore.setTheme(getDefaultThemeByAppearance());
            }
        } catch (error) {
            logError('SessionManager.onSessionExpired', getFullErrorMessage(error));
        } finally {
            this.terminatingSessionUrl.delete(serverUrl);
        }
    };
}

const SessionManager = new SessionManagerSingleton();
export default SessionManager;
