// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database, Q} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import {MM_TABLES, SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type ConfigModel from '@plaatfm/core/database/models/server/config';
import type SystemModel from '@plaatfm/core/database/models/server/system';

export type PrepareCommonSystemValuesArgs = {
    currentUserId?: string;
    currentDriveId?: string;
    locale?: string;
    theme?: string;
    sessionExpiration?: string;
};

const {
    SERVER: {SYSTEM, CONFIG},
} = MM_TABLES;

export const querySystemValue = (database: Database, key: string) => {
    return database.get<SystemModel>(SYSTEM).query(Q.where('id', key), Q.take(1));
};

export const getSystemValue = async <T = unknown>(database: Database, key: string): Promise<T | undefined> => {
    try {
        const records = await querySystemValue(database, key).fetch();
        return records[0]?.value as T | undefined;
    } catch {
        return undefined;
    }
};

export const observeSystemValue = <T = unknown>(database: Database, key: string) => {
    return querySystemValue(database, key)
        .observe()
        .pipe(
            switchMap((result) =>
                result.length ? result[0].observe() : of$({value: undefined} as {value: T | undefined}),
            ),
            switchMap((model) => of$((model as {value: T | undefined}).value)),
        );
};

export const getCurrentUserId = async (database: Database): Promise<string> => {
    const value = await getSystemValue<string>(database, SYSTEM_IDENTIFIERS.CURRENT_USER_ID);
    return value || '';
};

export const observeCurrentUserId = (database: Database) => {
    return observeSystemValue<string>(database, SYSTEM_IDENTIFIERS.CURRENT_USER_ID).pipe(
        switchMap((value) => of$(value || '')),
    );
};

export const getCurrentDriveId = async (database: Database): Promise<string> => {
    const value = await getSystemValue<string>(database, SYSTEM_IDENTIFIERS.CURRENT_DRIVE_ID);
    return value || '';
};

export const observeCurrentDriveId = (database: Database) => {
    return observeSystemValue<string>(database, SYSTEM_IDENTIFIERS.CURRENT_DRIVE_ID).pipe(
        switchMap((value) => of$(value || '')),
    );
};

export const getConfig = async (database: Database) => {
    const configList = await database.get<ConfigModel>(CONFIG).query().fetch();
    const config: Record<string, unknown> = {};
    configList.forEach((v) => {
        config[v.id] = v.value;
    });
    return config;
};

/** The four config keys SecurityManager gates on (refs `getSecurityConfig`). */
export const getSecurityConfig = async (database: Database): Promise<SecurityClientConfig> => {
    const configList = await database
        .get<ConfigModel>(CONFIG)
        .query(
            Q.where(
                'id',
                Q.oneOf([
                    'MobileEnableBiometrics',
                    'MobileJailbreakProtection',
                    'MobilePreventScreenCapture',
                    'SiteName',
                ]),
            ),
        )
        .fetch();
    const config: Record<string, unknown> = {};
    configList.forEach((v) => {
        config[v.id] = v.value;
    });
    return config as SecurityClientConfig;
};

export const queryConfigValue = (database: Database, key: string) => {
    return database.get<ConfigModel>(CONFIG).query(Q.where('id', Q.eq(key)));
};

export const getConfigValue = async <T = unknown>(database: Database, key: string) => {
    const list = await queryConfigValue(database, key).fetch();
    return list.length ? (list[0].value as T) : undefined;
};

export const getConfigBooleanValue = async (database: Database, key: string, defaultValue = false) => {
    const v = await getConfigValue<string>(database, key);
    return v ? v === 'true' : defaultValue;
};

export const observeConfigValue = <T = unknown>(database: Database, key: string) => {
    return queryConfigValue(database, key)
        .observe()
        .pipe(
            switchMap((result) =>
                result.length ? result[0].observe() : of$({value: undefined} as {value: T | undefined}),
            ),
            switchMap((model) => of$((model as {value: T | undefined}).value)),
        );
};

export async function prepareCommonSystemValues(
    operator: ServerDataOperator,
    values: PrepareCommonSystemValuesArgs,
): Promise<SystemModel[]> {
    try {
        const systems: {id: string; value: unknown}[] = [];
        if (values.currentUserId !== undefined) {
            systems.push({id: SYSTEM_IDENTIFIERS.CURRENT_USER_ID, value: values.currentUserId});
        }
        if (values.currentDriveId !== undefined) {
            systems.push({id: SYSTEM_IDENTIFIERS.CURRENT_DRIVE_ID, value: values.currentDriveId});
        }
        if (values.locale !== undefined) {
            systems.push({id: SYSTEM_IDENTIFIERS.LOCALE, value: values.locale});
        }
        if (values.theme !== undefined) {
            systems.push({id: SYSTEM_IDENTIFIERS.THEME, value: values.theme});
        }
        if (values.sessionExpiration !== undefined) {
            systems.push({id: SYSTEM_IDENTIFIERS.SESSION_EXPIRATION, value: values.sessionExpiration});
        }
        if (!systems.length) {
            return [];
        }
        return operator.handleSystem({systems, prepareRecordsOnly: true});
    } catch {
        return [];
    }
}
