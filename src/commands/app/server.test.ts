// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@/database/manager';
import SecurityManager from '@/managers/security_manager';
import {publishSession} from '@/managers/shell_bridge';
import {getServer} from '@/queries/app/servers';
import {logError} from '@/utils/log';

import * as Actions from '@/commands/app/server';

import type ServersModel from '@/database/models/app/servers';

jest.mock('@/queries/app/servers', () => ({getServer: jest.fn()}));
jest.mock('@/managers/shell_bridge', () => ({publishSession: jest.fn()}));
jest.mock('@/managers/security_manager', () => ({
    __esModule: true,
    default: {
        isDeviceJailbroken: jest.fn(),
        authenticateWithBiometricsIfNeeded: jest.fn(),
    },
}));
jest.mock('@/utils/log');

describe('switchToServer', () => {
    beforeEach(async () => {
        await DatabaseManager.init(['serverUrl']);
        jest.mocked(SecurityManager.isDeviceJailbroken).mockResolvedValue(false);
        jest.mocked(SecurityManager.authenticateWithBiometricsIfNeeded).mockResolvedValue(true);
    });

    afterEach(async () => {
        await DatabaseManager.destroyServerDatabase('serverUrl');
    });

    it('should log error when server is not found', async () => {
        jest.mocked(getServer).mockResolvedValueOnce(undefined);
        const callback = jest.fn();

        expect(await Actions.switchToServer('serverUrl', callback)).toBe(false);

        expect(callback).toHaveBeenCalled();
        expect(logError).toHaveBeenCalledWith('Switch to Server with url serverUrl not found');
        expect(publishSession).not.toHaveBeenCalled();
    });

    it('should make the server active, then publish its session', async () => {
        const setActiveSpy = jest.spyOn(DatabaseManager, 'setActiveServerDatabase');
        jest.mocked(getServer).mockResolvedValueOnce({url: 'serverUrl', lastActiveAt: 123} as ServersModel);

        expect(await Actions.switchToServer('serverUrl')).toBe(true);

        expect(SecurityManager.isDeviceJailbroken).toHaveBeenCalledWith('serverUrl');
        expect(SecurityManager.authenticateWithBiometricsIfNeeded).toHaveBeenCalledWith('serverUrl');
        expect(setActiveSpy).toHaveBeenCalledWith('serverUrl', {
            skipJailbreakCheck: true,
            skipBiometricCheck: true,
            forceSwitch: false,
        });
        expect(publishSession).toHaveBeenCalledWith('serverUrl');
        expect(setActiveSpy.mock.invocationCallOrder[0]).toBeLessThan(
            jest.mocked(publishSession).mock.invocationCallOrder[0],
        );
    });

    it('should not switch when the device is jailbroken', async () => {
        const setActiveSpy = jest.spyOn(DatabaseManager, 'setActiveServerDatabase');
        jest.mocked(getServer).mockResolvedValueOnce({url: 'serverUrl', lastActiveAt: 123} as ServersModel);
        jest.mocked(SecurityManager.isDeviceJailbroken).mockResolvedValue(true);

        expect(await Actions.switchToServer('serverUrl')).toBe(false);
        expect(setActiveSpy).not.toHaveBeenCalled();
        expect(publishSession).not.toHaveBeenCalled();
    });

    it('should not switch when biometric authentication is not completed', async () => {
        const setActiveSpy = jest.spyOn(DatabaseManager, 'setActiveServerDatabase');
        jest.mocked(getServer).mockResolvedValueOnce({url: 'serverUrl', lastActiveAt: 123} as ServersModel);
        jest.mocked(SecurityManager.authenticateWithBiometricsIfNeeded).mockResolvedValue(false);

        expect(await Actions.switchToServer('serverUrl')).toBe(false);
        expect(setActiveSpy).not.toHaveBeenCalled();
        expect(publishSession).not.toHaveBeenCalled();
    });

    it('should not switch a server that was never active', async () => {
        const setActiveSpy = jest.spyOn(DatabaseManager, 'setActiveServerDatabase');
        jest.mocked(getServer).mockResolvedValueOnce({url: 'serverUrl', lastActiveAt: 0} as ServersModel);

        expect(await Actions.switchToServer('serverUrl')).toBe(false);
        expect(SecurityManager.isDeviceJailbroken).not.toHaveBeenCalled();
        expect(setActiveSpy).not.toHaveBeenCalled();
    });
});
