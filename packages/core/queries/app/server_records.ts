import {Q} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type ServersModel from '@plaatfm/core/database/models/app/servers';
import type {Database} from '@nozbe/watermelondb';

/**
 * Reads of the `servers` table that take the app database as an argument.
 *
 * DatabaseManager needs these itself, so they must not import it: everything
 * else reads servers through `queries/app/servers`.
 */
const {
    APP: {SERVERS},
} = MM_TABLES;

export const findAllServers = async (database?: Database): Promise<ServersModel[]> => {
    try {
        return (await database?.get<ServersModel>(SERVERS).query().fetch()) ?? [];
    } catch {
        return [];
    }
};

export const findServer = async (database: Database | undefined, serverUrl: string) => {
    try {
        const servers = await database?.get<ServersModel>(SERVERS).query(Q.where('url', serverUrl)).fetch();
        return servers?.[0];
    } catch {
        return undefined;
    }
};

export const findServerByIdentifier = async (database: Database | undefined, identifier: string) => {
    try {
        const servers = await database?.get<ServersModel>(SERVERS).query(Q.where('identifier', identifier)).fetch();
        return servers?.[0];
    } catch {
        return undefined;
    }
};

export const findActiveServer = async (database?: Database) => {
    const servers = await findAllServers(database);

    // In mattermost a server row without an identifier is not a usable
    // session. This app also creates rows without one (the GTK shell seeds
    // its server directly), so fall back to every row when none has an
    // identifier rather than reporting "No active server".
    const identified = servers.filter((s) => s.identifier);
    const candidates = identified.length ? identified : servers;
    if (!candidates.length) {
        return undefined;
    }

    return candidates.reduce((a, b) => (b.lastActiveAt > a.lastActiveAt ? b : a));
};
