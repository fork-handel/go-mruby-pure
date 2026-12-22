import {AppState, DeviceEventEmitter, Platform} from 'react-native';
import {disableFakeTimers, enableFakeTimers, flushAllTimers} from '@test/timer_helpers';
import {router} from 'expo-router';

import {storeOnboardingViewedValue} from '@plaatfm/core/commands/app/global';
import {cancelAllSessionNotifications, terminateSession} from '@plaatfm/core/commands/local/session';
import {logout, scheduleSessionNotification} from '@plaatfm/core/commands/remote/session';
import {Events} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getAllServerCredentials} from '@plaatfm/core/utils/credentials';
import {determineRouteFromLaunchProps} from '@plaatfm/core/auth/launch';
import SecurityManager from '@plaatfm/core/managers/security_manager';
import SessionAttributesManager from '@plaatfm/core/managers/session_attributes_manager';
import {getAllServers, getServerDisplayName} from '@plaatfm/core/queries/app/servers';
import EphemeralStore from '@plaatfm/core/store/ephemeral_store';
import {getNotificationsState, removeNotifications, setNotifications} from '@plaatfm/core/store/notifications_store';
import {getWebConfig, setWebConfig} from '@plaatfm/core/utils/web_config_store';

(globalThis as any).requestAnimationFrame = (cb: () => void) => {
    cb();
    return 0;
};

import SessionManager from '@plaatfm/core/managers/session_manager';

jest.mock('expo-router', () => ({router: {replace: jest.fn()}}));

jest.mock('react-native', () => {
    const listeners: Record<string, (...args: any[]) => any> = {};
    return {
        Platform: {OS: 'ios', select: (obj: any) => obj.ios ?? obj.default},
        AppState: {
            currentState: 'active',
            addEventListener: jest.fn((event: string, cb: (...args: any[]) => any) => {
                listeners[event] = cb;
                return {remove: jest.fn()};
            }),
        },
        DeviceEventEmitter: {
            addListener: jest.fn((event: string, cb: (...args: any[]) => any) => {
                listeners[event] = cb;
                return {remove: jest.fn()};
            }),
            emit: jest.fn(),
            __listeners: listeners,
        },
    };
});

jest.mock('@plaatfm/core/commands/app/global', () => ({storeOnboardingViewedValue: jest.fn()}));
jest.mock('@plaatfm/core/commands/local/session', () => ({
    cancelAllSessionNotifications: jest.fn(),
    terminateSession: jest.fn(async () => ({data: true})),
}));
jest.mock('@plaatfm/core/commands/remote/session', () => ({
    logout: jest.fn(async () => ({data: true})),
    scheduleSessionNotification: jest.fn(async () => ({})),
}));
jest.mock('@plaatfm/core/database/manager', () => ({
    __esModule: true,
    default: {
        getActiveServerUrl: jest.fn(),
        serverDatabases: {},
    },
}));
jest.mock('@plaatfm/core/utils/credentials', () => ({getAllServerCredentials: jest.fn()}));
jest.mock('@plaatfm/core/auth/launch', () => ({determineRouteFromLaunchProps: jest.fn()}));
jest.mock('@plaatfm/core/managers/session_attributes_manager', () => ({
    __esModule: true,
    default: {removeServer: jest.fn()},
}));
jest.mock('@plaatfm/core/managers/security_manager', () => ({
    __esModule: true,
    default: {removeServer: jest.fn()},
}));
jest.mock('@plaatfm/core/queries/app/servers', () => ({
    getAllServers: jest.fn(),
    getServerDisplayName: jest.fn(),
}));
jest.mock('@plaatfm/core/store/ephemeral_store', () => ({
    __esModule: true,
    default: {
        setTheme: jest.fn(),
        isSilentLogout: jest.fn(() => false),
        clearSilentLogout: jest.fn(),
        setSilentLogout: jest.fn(),
    },
}));
jest.mock('@plaatfm/core/utils/theme/default', () => ({getDefaultThemeByAppearance: jest.fn(() => ({type: 'light'}))}));
jest.mock('@plaatfm/core/utils/route_params', () => ({propsToParams: jest.fn((p) => p)}));
jest.mock('@plaatfm/core/utils/helpers', () => ({isMainActivity: jest.fn(() => true)}));
jest.mock('@plaatfm/core/utils/log', () => ({logDebug: jest.fn(), logError: jest.fn()}));
jest.mock('@plaatfm/core/utils/errors', () => ({getFullErrorMessage: jest.fn((e) => String(e))}));

const listeners = (DeviceEventEmitter as unknown as {__listeners: Record<string, (...args: any[]) => any>}).__listeners;
const onChange = (AppState.addEventListener as jest.Mock).mock.calls.find(
    ([event]: [string]) => event === 'change',
)?.[1] as (state: any) => Promise<void>;

describe('SessionManager', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (EphemeralStore.isSilentLogout as jest.Mock).mockReturnValue(false);
        (getAllServerCredentials as jest.Mock).mockResolvedValue([{serverUrl: 'https://a.example.com'}]);
        (DatabaseManager.getActiveServerUrl as jest.Mock).mockResolvedValue('https://a.example.com');
        (getServerDisplayName as jest.Mock).mockResolvedValue('Server A');
        (getAllServers as jest.Mock).mockResolvedValue([]);
        (determineRouteFromLaunchProps as jest.Mock).mockResolvedValue({route: '/login', params: {}});
        removeNotifications('https://a.example.com');
        setWebConfig('https://a.example.com', {
            yjsServerUrl: 'wss://stale.example',
            copilotRuntimeUrl: 'https://copilot.stale',
        });
        setNotifications('https://a.example.com', [{notification_id: 'n1', message: 'stale'} as any]);
    });

    it('init cancels all session notifications', () => {
        SessionManager.init();
        expect(cancelAllSessionNotifications).toHaveBeenCalled();
    });

    it('schedules session notifications when app goes inactive', async () => {
        await onChange('inactive');
        expect(scheduleSessionNotification).toHaveBeenCalledWith('https://a.example.com');
    });

    it('cancels notifications when app becomes active', async () => {
        enableFakeTimers();
        await onChange('active');
        await flushAllTimers();
        expect(cancelAllSessionNotifications).toHaveBeenCalled();
        disableFakeTimers();
    });

    it('skips navigation on silent logout but still terminates the session', async () => {
        (DatabaseManager as any).serverDatabases = {};
        (EphemeralStore.isSilentLogout as jest.Mock).mockReturnValue(true);
        const onLogout = listeners[Events.SERVER_LOGOUT];
        expect(onLogout).toBeDefined();

        await onLogout({serverUrl: 'https://a.example.com', removeServer: false});

        expect(terminateSession).toHaveBeenCalledWith('https://a.example.com', false);
        expect(SessionAttributesManager.removeServer).toHaveBeenCalledWith('https://a.example.com');
        expect(SecurityManager.removeServer).toHaveBeenCalledWith('https://a.example.com');
        expect(router.replace).not.toHaveBeenCalled();
        expect(EphemeralStore.clearSilentLogout).toHaveBeenCalledWith('https://a.example.com');
    });

    it('handles server logout for active server', async () => {
        (DatabaseManager as any).serverDatabases = {};
        const onLogout = listeners[Events.SERVER_LOGOUT];
        expect(onLogout).toBeDefined();

        await onLogout({serverUrl: 'https://a.example.com', removeServer: false});

        expect(terminateSession).toHaveBeenCalledWith('https://a.example.com', false);
        expect(SessionAttributesManager.removeServer).toHaveBeenCalledWith('https://a.example.com');
        expect(storeOnboardingViewedValue).toHaveBeenCalledWith(false);
        expect(router.replace).toHaveBeenCalled();
        expect(EphemeralStore.setTheme).toHaveBeenCalled();
        expect(EphemeralStore.clearSilentLogout).toHaveBeenCalledWith('https://a.example.com');
        // Keyed stores survive a logout: only the terminated server's
        // notification cache is dropped.
        expect(getWebConfig('https://a.example.com')).toEqual({
            yjsServerUrl: 'wss://stale.example',
            copilotRuntimeUrl: 'https://copilot.stale',
        });
        expect(getNotificationsState('https://a.example.com').notifications).toEqual([]);
    });

    it('handles session expired by logging out and routing', async () => {
        const onExpired = listeners[Events.SESSION_EXPIRED];
        expect(onExpired).toBeDefined();

        await onExpired('https://a.example.com');

        expect(logout).toHaveBeenCalledWith('https://a.example.com', undefined, {
            skipServerLogout: true,
            skipEvents: true,
        });
        expect(terminateSession).toHaveBeenCalledWith('https://a.example.com', false);
        expect(router.replace).toHaveBeenCalled();
        expect(EphemeralStore.setTheme).toHaveBeenCalled();
        expect(getWebConfig('https://a.example.com')).toEqual({
            yjsServerUrl: 'wss://stale.example',
            copilotRuntimeUrl: 'https://copilot.stale',
        });
        expect(getNotificationsState('https://a.example.com').notifications).toEqual([]);
    });

    it('cleans up an expired background server without navigating away from the active one', async () => {
        (DatabaseManager.getActiveServerUrl as jest.Mock).mockResolvedValue('https://active.example.com');
        const onExpired = listeners[Events.SESSION_EXPIRED];
        expect(onExpired).toBeDefined();

        await onExpired('https://other.example.com');

        expect(logout).toHaveBeenCalledWith('https://other.example.com', undefined, {
            skipServerLogout: true,
            skipEvents: true,
        });
        expect(terminateSession).toHaveBeenCalledWith('https://other.example.com', false);
        expect(SessionAttributesManager.removeServer).toHaveBeenCalledWith('https://other.example.com');
        expect(SecurityManager.removeServer).toHaveBeenCalledWith('https://other.example.com');
        expect(router.replace).not.toHaveBeenCalled();
        expect(EphemeralStore.setTheme).not.toHaveBeenCalled();
        expect(getWebConfig('https://a.example.com')).toEqual({
            yjsServerUrl: 'wss://stale.example',
            copilotRuntimeUrl: 'https://copilot.stale',
        });
        expect(getNotificationsState('https://a.example.com').notifications).toEqual([
            {notification_id: 'n1', message: 'stale'},
        ]);
    });

    it('ignores duplicate session expiry events while the same server is terminating', async () => {
        (DatabaseManager.getActiveServerUrl as jest.Mock).mockResolvedValue('https://active.example.com');
        let resolveLogout: (() => void) | undefined;
        (logout as jest.Mock).mockImplementation(
            () =>
                new Promise((resolve) => {
                    resolveLogout = () => resolve({data: true});
                }),
        );

        const onExpired = listeners[Events.SESSION_EXPIRED];
        expect(onExpired).toBeDefined();

        const first = onExpired('https://dup.example.com');
        const second = onExpired('https://dup.example.com');
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();

        expect(logout).toHaveBeenCalledTimes(1);
        resolveLogout?.();
        await Promise.all([first, second]);

        expect(terminateSession).toHaveBeenCalledTimes(1);
        expect(SessionAttributesManager.removeServer).toHaveBeenCalledTimes(1);
        expect(router.replace).not.toHaveBeenCalled();
    });
});
