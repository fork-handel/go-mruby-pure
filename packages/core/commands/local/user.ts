// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import {getCurrentUserId} from '@plaatfm/core/queries/servers/system';
import {getUserById} from '@plaatfm/core/queries/servers/user';
import {logError} from '@plaatfm/core/utils/log';

const DEFAULT_LOCALE = 'en';

export async function setUserLocale(serverUrl: string, userId: string, locale: string) {
    try {
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const user = await getUserById(database, userId);
        if (!user) {
            return {error: 'User not found'};
        }
        await database.write(async () => {
            await user.update((u: any) => {
                u.preferredLanguage = locale;
            });
        });
        return {user};
    } catch (error) {
        logError('setUserLocale', error);
        return {error};
    }
}

/**
 * Writes the account's role names onto the user record, mattermost's
 * `user.roles`. The permissions those names resolve to live in the Role table
 * (see `handleRole`); this only stores the assignment.
 */
export async function setUserRoles(serverUrl: string, userId: string, roles: string[]) {
    try {
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const user = await getUserById(database, userId);
        if (!user) {
            return {error: 'User not found'};
        }
        const rolesString = roles.filter(Boolean).join(' ');
        await database.write(async () => {
            await user.update((u: any) => {
                u.roles = rolesString;
            });
        });
        return {user};
    } catch (error) {
        logError('setUserRoles', error);
        return {error};
    }
}

/**
 * refs/mattermost-mobile `getCurrentUserLocale`: the signed-in user's locale,
 * falling back to English. Our user rows carry `preferredLanguage` where
 * mattermost carries `locale`.
 */
export const getCurrentUserLocale = async (serverUrl: string): Promise<string> => {
    try {
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const currentUserId = await getCurrentUserId(database);
        const user = currentUserId ? await getUserById(database, currentUserId) : undefined;
        return user?.preferredLanguage || DEFAULT_LOCALE;
    } catch (error) {
        logError('Failed getCurrentUserLocale', error);
        return DEFAULT_LOCALE;
    }
};
