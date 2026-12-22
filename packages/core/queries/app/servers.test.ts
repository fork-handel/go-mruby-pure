import DatabaseManager from '@plaatfm/core/database/manager';

import {getActiveServer} from '@plaatfm/core/queries/app/servers';

jest.mock('@plaatfm/core/database/manager', () => ({
    __esModule: true,
    default: {getAppDatabaseAndOperator: jest.fn()},
}));

const row = (url: string, identifier: string, lastActiveAt: number) => ({url, identifier, lastActiveAt});

function withRows(rows: ReturnType<typeof row>[]) {
    (DatabaseManager.getAppDatabaseAndOperator as jest.Mock).mockReturnValue({
        database: {
            get: () => ({
                query: () => ({
                    fetch: async () => rows,
                }),
            }),
        },
    });
}

describe('Servers Queries', () => {
    describe('queryServerDisplayName', () => {
        it.todo('add tests for queryServerDisplayName');
    });

    describe('queryAllActiveServers', () => {
        it.todo('add tests for queryAllActiveServers');
    });

    describe('getServer', () => {
        it.todo('add tests for getServer');
    });

    describe('getAllServers', () => {
        it.todo('add tests for getAllServers');
    });

    describe('getActiveServer', () => {
        it('prefers an identified server over a newer unidentified row', async () => {
            withRows([row('https://identified.example', 'appv1', 1), row('https://unidentified.example', '', 9)]);

            await expect(getActiveServer()).resolves.toMatchObject({url: 'https://identified.example'});
        });

        it('falls back to the newest row when none has an identifier', async () => {
            withRows([row('https://a.example', '', 1), row('https://b.example', '', 5)]);

            await expect(getActiveServer()).resolves.toMatchObject({url: 'https://b.example'});
        });

        it('returns undefined when there are no servers', async () => {
            withRows([]);

            await expect(getActiveServer()).resolves.toBeUndefined();
        });
    });

    describe('getActiveServerUrl', () => {
        it.todo('add tests for getActiveServerUrl');
    });

    describe('getDefaultServerUrl', () => {
        it.todo('add tests for getDefaultServerUrl');
    });

    describe('getWipedServers', () => {
        it.todo('add tests for getWipedServers');
    });

    describe('getServerByIdentifier', () => {
        it.todo('add tests for getServerByIdentifier');
    });

    describe('getServerByDisplayName', () => {
        it.todo('add tests for getServerByDisplayName');
    });

    describe('getServerDisplayName', () => {
        it.todo('add tests for getServerDisplayName');
    });

    describe('observeServerDisplayName', () => {
        it.todo('add tests for observeServerDisplayName');
    });

    describe('observeAllActiveServers', () => {
        it.todo('add tests for observeAllActiveServers');
    });

    describe('observeAllServers', () => {
        it.todo('add tests for observeAllServers');
    });

    describe('observeServerById', () => {
        it.todo('add tests for observeServerById');
    });

    describe('observeServersByIds', () => {
        it.todo('add tests for observeServersByIds');
    });
});
