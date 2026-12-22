// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Q} from '@nozbe/watermelondb';

import {GLOBAL_IDENTIFIERS, MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';

const {
    APP: {GLOBAL},
} = MM_TABLES;

export const getDeviceToken = async (): Promise<string> => {
    try {
        const {database} = DatabaseManager.getAppDatabaseAndOperator();
        const tokens = await database.get(GLOBAL).find(GLOBAL_IDENTIFIERS.DEVICE_TOKEN);
        return (tokens as any)?.value || '';
    } catch {
        return '';
    }
};

export const queryGlobalValue = (key: string) => {
    try {
        const {database} = DatabaseManager.getAppDatabaseAndOperator();
        return database.get(GLOBAL).query(Q.where('id', key), Q.take(1));
    } catch {
        return undefined;
    }
};

export const getOnboardingViewed = async (): Promise<boolean> => {
    try {
        const {database} = DatabaseManager.getAppDatabaseAndOperator();
        const onboardingVal = await database.get(GLOBAL).find(GLOBAL_IDENTIFIERS.ONBOARDING);
        return (onboardingVal as any)?.value ?? false;
    } catch {
        return false;
    }
};
