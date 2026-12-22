// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import TestHelper from '@test/test_helper';
import {getDeviceToken, getOnboardingViewed} from '@plaatfm/core/queries/app/global';

import {storeGlobal, storeDeviceToken, storeOnboardingViewedValue} from '@plaatfm/core/commands/app/global';

const serverUrl = 'server.test.com';

// react-native-keychain is covered by the in-memory mock in test/unit/setup.ts;
// a requireActual factory here loads the real native module, which cannot
// load under Jest (SyntaxError), taking the whole suite down with it.

jest.mock('@plaatfm/core/utils/log', () => ({
    logError: jest.fn(),
}));

describe('/app/actions/app/global', () => {
    beforeEach(async () => {
        await DatabaseManager.init([serverUrl]);
    });

    afterEach(async () => {
        await DatabaseManager.destroyServerDatabase(serverUrl);
    });

    test('storeDeviceToken', async () => {
        let storedValue = await getDeviceToken();
        expect(storedValue).toBe('');

        const inputValue = 'new-token';
        await storeDeviceToken(inputValue);

        storedValue = await getDeviceToken();
        expect(storedValue).toBe(inputValue);
    });

    test('storeOnboardingViewedValue', async () => {
        let storedValue = await getOnboardingViewed();
        expect(storedValue).toBe(false);

        await storeOnboardingViewedValue();
        storedValue = await getOnboardingViewed();
        expect(storedValue).toBe(true);

        await storeOnboardingViewedValue(false);
        storedValue = await getOnboardingViewed();
        expect(storedValue).toBe(false);
    });

    test('storeGlobal catch error', async () => {
        delete DatabaseManager.appDatabase;

        const response = await storeGlobal('key', '');

        expect(response).toMatchObject({error: expect.any(Error)});

        // @ts-expect-error testing error message
        expect(response.error.message).toBe('App database not found');
    });
});
