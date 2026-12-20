// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Model} from '@nozbe/watermelondb';

/** Marker for non-default persistence behavior on this server's local database. */
export type PersistenceFlag = '' | 'wiped' | 'zero-persistence';

/**
 * The Servers model identifies the various servers a user logs in to in a
 * multi-server setup. The db_path field holds the path to the server database.
 */
declare class ServersModel extends Model {
    /** table (name) : Servers */
    static table: string;

    /** db_path : The file path where the database is stored */
    dbPath: string;

    /** display_name : The server display name */
    displayName: string;

    /** url : The online address for the server */
    url: string;

    /** last_active_at : The last time this server was active */
    lastActiveAt: number;

    /** identifier : Determines the installation identifier of a server */
    identifier: string;

    /** persistence_flag : Marker for non-default persistence behavior */
    persistenceFlag: PersistenceFlag;
}

export default ServersModel;
