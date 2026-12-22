// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import * as Expo from 'expo';
import {Alert} from 'react-native';

import errorHandling from '@plaatfm/core/utils/error_handling';
import * as Log from '@plaatfm/core/utils/log';
import {getFirstCall} from '@test/mock_helpers';

jest.mock('expo', () => ({
    reloadAppAsync: jest.fn(),
}));

jest.mock('@plaatfm/core/utils/log', () => ({
    logError: jest.fn(),
    logWarning: jest.fn(),
    logDebug: jest.fn(),
    logInfo: jest.fn(),
}));

describe('JavascriptAndNativeErrorHandler', () => {
    const logError = jest.spyOn(Log, 'logError');
    const error = 'some error';

    beforeEach(() => {
        jest.clearAllMocks();
        (global as any).ErrorUtils = {
            setGlobalHandler: jest.fn(),
            getGlobalHandler: jest.fn(),
        };
    });

    it('should register the global error handler', () => {
        errorHandling.initializeErrorHandling();
        expect((global as any).ErrorUtils.setGlobalHandler).toHaveBeenCalledTimes(1);
        expect((global as any).ErrorUtils.setGlobalHandler).toHaveBeenCalledWith(errorHandling.errorHandler);
    });

    it('should log non-fatal errors', () => {
        errorHandling.errorHandler(error, false);
        expect(logError).toHaveBeenCalledTimes(1);
        expect(logError).toHaveBeenCalledWith('Handling Javascript error', error, false);
    });

    it('should show alert for fatal errors', () => {
        const reloadAppAsync = jest.spyOn(Expo, 'reloadAppAsync');
        const alert = jest.spyOn(Alert, 'alert');

        const originalDev = (global as any).__DEV__;
        (global as any).__DEV__ = false;
        try {
            const throwError = new Error(error);
            errorHandling.errorHandler(throwError, true);

            expect(logError).toHaveBeenCalledWith('Handling Javascript error', throwError, true);
            expect(alert).toHaveBeenCalledTimes(1);
            expect(getFirstCall(alert).length).toBe(4);

            getFirstCall(alert)[2]?.[0]?.onPress?.();
            expect(reloadAppAsync).toHaveBeenCalledWith('Fatal error recovery');
        } finally {
            (global as any).__DEV__ = originalDev;
        }
    });
});
