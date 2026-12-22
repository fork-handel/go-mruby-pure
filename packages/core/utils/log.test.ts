// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {logError, logWarning, logInfo, logDebug} from '@plaatfm/core/utils/log';

// Mock console methods
const originalConsole = global.console;

// @ts-expect-error global not in TS def
global.console = {
    error: jest.fn(),
    warn: jest.fn(),
    log: jest.fn(),
    debug: jest.fn(),
};

describe('Logging functions', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    afterAll(() => {
        global.console = originalConsole;
    });

    test('logError logs error', () => {
        const args = ['Error message'];
        logError(...args);
        expect(console.error).toHaveBeenCalledWith(...args);
    });

    test('logWarning logs warning', () => {
        const args = ['Warning message'];
        logWarning(...args);
        expect(console.warn).toHaveBeenCalledWith(...args);
    });

    test('logInfo logs info', () => {
        const args = ['Info message'];
        logInfo(...args);
        expect(console.log).toHaveBeenCalledWith(...args);
    });

    test('logDebug logs debug', () => {
        const args = ['Debug message'];
        logDebug(...args);
        expect(console.debug).toHaveBeenCalledWith(...args);
    });
});
