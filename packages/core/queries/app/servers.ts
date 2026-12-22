// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Q} from '@nozbe/watermelondb';
import {of as of$, switchMap, distinctUntilChanged} from 'rxjs';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import {findActiveServer, findAllServers, findServer, findServerByIdentifier} from '@plaatfm/core/queries/app/server_records';

import type ServersModel from '@plaatfm/core/database/models/app/servers';

const {
    APP: {SERVERS},
} = MM_TABLES;

const appDatabase = () => {
    try {
        return DatabaseManager.getAppDatabaseAndOperator().database;
    } catch {
        return undefined;
    }
};

export const queryServerDisplayName = (serverUrl: string) => {
    try {
        const {database} = DatabaseManager.getAppDatabaseAndOperator();
        return database.get<ServersModel>(SERVERS).query(Q.where('url', serverUrl));
    } catch {
        return undefined;
    }
};

export const queryAllActiveServers = () => {
    try {
        const {database} = DatabaseManager.getAppDatabaseAndOperator();
        return database
            .get<ServersModel>(SERVERS)
            .query(
                Q.and(Q.where('identifier', Q.notEq('')), Q.where('last_active_at', Q.gt(0))),
                Q.sortBy('last_active_at', Q.desc),
            );
    } catch {
        return undefined;
    }
};

export const getServer = async (serverUrl: string) => findServer(appDatabase(), serverUrl);

export const getAllServers = async () => findAllServers(appDatabase());

export const getActiveServer = async () => findActiveServer(appDatabase());

export const getActiveServerUrl = async () => {
    const server = await getActiveServer();
    return server?.url || '';
};

/**
 * Best-effort server URL for contexts that must work signed out (public link
 * routes). Prefers the active session server, then falls back to any known
 * server record so a logged-out device can still resolve a shared link.
 */
export const getDefaultServerUrl = async (): Promise<string | undefined> => {
    const active = await getActiveServerUrl();
    if (active) {
        return active;
    }
    const servers = await getAllServers();
    if (servers[0]?.url) {
        return servers[0].url;
    }
    // Web: a fresh anonymous browser (e.g. opening a public link) has no
    // server row at all; the deployment serving this bundle is the server
    // the link belongs to, so fall back to the page origin.
    if (typeof location !== 'undefined' && location.origin && /^https?:$/.test(location.protocol)) {
        return location.origin;
    }
    return undefined;
};

export const getWipedServers = async () => {
    try {
        const {database} = DatabaseManager.getAppDatabaseAndOperator();
        return database.get<ServersModel>(SERVERS).query(Q.where('persistence_flag', 'wiped')).fetch();
    } catch {
        return [];
    }
};

export const getServerByIdentifier = async (identifier: string) => findServerByIdentifier(appDatabase(), identifier);

export const getServerByDisplayName = async (displayName: string) => {
    const servers = await getAllServers();
    const server = servers.find((s) => s.displayName.toLowerCase() === displayName.toLowerCase());
    return server;
};

export const getServerDisplayName = async (serverUrl: string) => {
    const servers = await queryServerDisplayName(serverUrl)?.fetch();
    return servers?.[0].displayName || serverUrl;
};

export const observeServerDisplayName = (serverUrl: string) => {
    return queryServerDisplayName(serverUrl)
        ?.observeWithColumns(['display_name'])
        .pipe(
            switchMap((s) => of$(s.length ? s[0].displayName : serverUrl)),
            distinctUntilChanged(),
        );
};

/** Every column the server rows render/compare (see GROUP_LIST_COLUMNS in queries/servers/group.ts). */
const SERVER_LIST_COLUMNS = ['db_path', 'display_name', 'url', 'last_active_at', 'identifier', 'persistence_flag'];

export const observeAllActiveServers = () => {
    return queryAllActiveServers()?.observeWithColumns(SERVER_LIST_COLUMNS) || of$([]);
};

/**
 * Every server row with a URL, active or not, with the columns the account
 * lists render. Unlike `observeAllActiveServers` this keeps rows whose
 * `lastActiveAt` is still 0 (a server added but not yet switched to) and rows
 * without an identifier (this app may create them that way).
 */
export const observeAllServers = () => {
    try {
        const {database} = DatabaseManager.getAppDatabaseAndOperator();
        return database
            .get<ServersModel>(SERVERS)
            .query(Q.where('url', Q.notEq('')))
            .observeWithColumns(['display_name', 'last_active_at']);
    } catch {
        return of$([]);
    }
};

export const observeServerById = (serverId: string) => {
    try {
        const {database} = DatabaseManager.getAppDatabaseAndOperator();
        return database
            .get<ServersModel>(SERVERS)
            .query(Q.where('id', serverId), Q.take(1))
            .observe()
            .pipe(switchMap((servers) => (servers.length ? servers[0].observe() : of$(undefined))));
    } catch {
        return of$(undefined);
    }
};

export const observeServersByIds = (serverIds: string[]) => {
    try {
        const {database} = DatabaseManager.getAppDatabaseAndOperator();
        return database
            .get<ServersModel>(SERVERS)
            .query(Q.where('id', Q.oneOf(serverIds)))
            .observeWithColumns(SERVER_LIST_COLUMNS);
    } catch {
        return of$([]);
    }
};
