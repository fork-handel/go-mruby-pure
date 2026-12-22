import {Q} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';

import type ServersModel from '@plaatfm/core/database/models/app/servers';

const {SERVERS} = MM_TABLES.APP;

export const subscribeActiveServers = (observer: (servers: ServersModel[]) => void) => {
    const db = DatabaseManager.appDatabase?.database;
    // This project may create servers with an empty identifier (unlike mattermost-mobile,
    // which always sets one). Observe all server rows and let the consumer pick the
    // active one by last_active_at; filtering on identifier would hide valid servers.
    return db
        ?.get<ServersModel>(SERVERS)
        .query(Q.where('url', Q.notEq('')))
        .observeWithColumns(['display_name', 'last_active_at'])
        .subscribe(observer);
};

export const subscribeAllServers = (observer: (servers: ServersModel[]) => void) => {
    const db = DatabaseManager.appDatabase?.database;
    return db?.get<ServersModel>(SERVERS).query().observeWithColumns(['last_active_at']).subscribe(observer);
};
