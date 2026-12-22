// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {GLOBAL_IDENTIFIERS} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getActiveServerUrl} from '@plaatfm/core/utils/credentials';
import {logError} from '@plaatfm/core/utils/log';

export const storeGlobal = async (id: string, value: unknown, prepareRecordsOnly = false) => {
    try {
        const {operator} = DatabaseManager.getAppDatabaseAndOperator();
        return operator.handleGlobal({
            globals: [{id, value}],
            prepareRecordsOnly,
        });
    } catch (error) {
        logError('storeGlobal', error);
        return {error};
    }
};

export const storeOnboardingViewedValue = async (value = true) => {
    return storeGlobal(GLOBAL_IDENTIFIERS.ONBOARDING, value, false);
};

export const storeDeviceToken = async (token: string, prepareRecordsOnly = false) => {
    return storeGlobal(GLOBAL_IDENTIFIERS.DEVICE_TOKEN, token, prepareRecordsOnly);
};

export const storeLastViewedPathAndServer = async (path: string) => {
    const currentServerUrl = await getActiveServerUrl();

    return storeGlobal(
        GLOBAL_IDENTIFIERS.LAST_VIEWED_PATH,
        {
            server_url: currentServerUrl,
            path: path,
        },
        false,
    );
};
