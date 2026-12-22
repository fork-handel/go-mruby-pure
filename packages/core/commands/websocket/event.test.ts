import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import DatabaseManager from '@plaatfm/core/database/manager';
import {
    fetchFavorites,
    fetchResourcesByPath,
    fetchSharedByMe,
    fetchSharedWithMe,
    fetchTrash,
} from '@plaatfm/core/commands/remote/resource';
import {logout} from '@plaatfm/core/commands/remote/session';
import {handleServerEvent} from '@plaatfm/core/commands/websocket/event';
import {showMessage} from '@plaatfm/core/store/messages_store';
import TestHelper from '@test/test_helper';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';

type Row = {remoteId: string; driveId: string; path: string; parentPath?: string};

const serverUrl = 'https://example.com';

jest.mock('@plaatfm/core/commands/remote/drive', () => ({fetchDrives: jest.fn(async () => ({}))}));
jest.mock('@plaatfm/core/commands/remote/resource', () => ({
    fetchFavorites: jest.fn(async () => ({})),
    fetchResourcesByPath: jest.fn(async () => ({})),
    fetchSharedByMe: jest.fn(async () => ({})),
    fetchSharedWithMe: jest.fn(async () => ({})),
    fetchTrash: jest.fn(async () => ({})),
}));
jest.mock('@plaatfm/core/commands/remote/session', () => ({logout: jest.fn(async () => ({}))}));
jest.mock('@plaatfm/core/store/messages_store', () => ({showMessage: jest.fn()}));

// The real sse module pulls in the native network client, which jest cannot
// load; the message-type strings are the wire contract with the server.
jest.mock('@plaatfm/core/client/rest/sse', () => ({
    MESSAGE_TYPE: {
        NOTIFICATION: 'userlog-notification',
        POSTPROCESSING_FINISHED: 'postprocessing-finished',
        FILE_LOCKED: 'file-locked',
        FILE_UNLOCKED: 'file-unlocked',
        FILE_TOUCHED: 'file-touched',
        ITEM_RENAMED: 'item-renamed',
        ITEM_TRASHED: 'item-trashed',
        ITEM_RESTORED: 'item-restored',
        ITEM_MOVED: 'item-moved',
        ITEM_FAVORITE_ADDED: 'item-favorite-added',
        ITEM_FAVORITE_REMOVED: 'item-favorite-removed',
        FOLDER_CREATED: 'folder-created',
        SPACE_CREATED: 'space-created',
        SPACE_DISABLED: 'space-disabled',
        SPACE_ENABLED: 'space-enabled',
        SPACE_DELETED: 'space-deleted',
        SPACE_MEMBER_ADDED: 'space-member-added',
        SPACE_MEMBER_REMOVED: 'space-member-removed',
        SPACE_SHARE_UPDATED: 'space-share-updated',
        SHARE_CREATED: 'share-created',
        SHARE_REMOVED: 'share-removed',
        SHARE_UPDATED: 'share-updated',
        LINK_CREATED: 'link-created',
        LINK_REMOVED: 'link-removed',
        LINK_UPDATED: 'link-updated',
        BACKCHANNEL_LOGOUT: 'backchannel-logout',
    },
}));

let operator: ServerDataOperator;

const seedResource = async (row: Row) => {
    await operator.handleResources({
        resources: [
            TestHelper.fakeResource({
                id: row.remoteId,
                name: row.path.split('/').pop() || row.path,
                path: row.path,
                parentReference: {driveId: row.driveId},
            }),
        ],
        prepareRecordsOnly: false,
    });
};

const seedDrive = async (drive: {id: string; driveType?: string}) => {
    await operator.handleDrives({
        drives: [TestHelper.fakeDrive({id: drive.id, driveType: drive.driveType})],
        prepareRecordsOnly: false,
    });
};

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
    ({operator} = DatabaseManager.serverDatabases[serverUrl]!);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('websocket event handling (spec 22)', () => {
    it('folder-created refetches the cached parent folder so the new folder appears without a reload', async () => {
        await seedResource({remoteId: 'drive1!root', driveId: 'drive1', path: '/'});

        await handleServerEvent(serverUrl, {
            type: 'folder-created',
            data: {itemid: 'drive1!newFolder', parentitemid: 'drive1!root', spaceid: 'drive1'},
        });

        expect(fetchResourcesByPath).toHaveBeenCalledTimes(1);
        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive1', '/');
        expect(fetchTrash).not.toHaveBeenCalled();
    });

    it('item-renamed refetches the item parent folder once (parent and item resolve to the same folder)', async () => {
        await seedResource({remoteId: 'drive1!sub', driveId: 'drive1', path: '/sub'});
        await seedResource({remoteId: 'drive1!file', driveId: 'drive1', path: '/sub/old', parentPath: '/sub'});

        await handleServerEvent(serverUrl, {
            type: 'item-renamed',
            data: {itemid: 'drive1!file', parentitemid: 'drive1!sub', spaceid: 'drive1'},
        });

        expect(fetchResourcesByPath).toHaveBeenCalledTimes(1);
        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive1', '/sub');
    });

    it('item-moved refetches both the new parent (from parentitemid) and the old parent (from the cached item)', async () => {
        await seedResource({remoteId: 'drive1!newParent', driveId: 'drive1', path: '/new'});
        await seedResource({remoteId: 'drive1!file', driveId: 'drive1', path: '/old/file', parentPath: '/old'});

        await handleServerEvent(serverUrl, {
            type: 'item-moved',
            data: {itemid: 'drive1!file', parentitemid: 'drive1!newParent', spaceid: 'drive1'},
        });

        expect(fetchResourcesByPath).toHaveBeenCalledTimes(2);
        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive1', '/new');
        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive1', '/old');
    });

    it('item-trashed refetches the parent folder and the personal trash list', async () => {
        await seedResource({remoteId: 'drive1!root', driveId: 'drive1', path: '/'});
        await seedResource({remoteId: 'drive1!file', driveId: 'drive1', path: '/file.txt', parentPath: '/'});
        await seedDrive({id: 'drive1', driveType: 'personal'});

        await handleServerEvent(serverUrl, {
            type: 'item-trashed',
            data: {itemid: 'drive1!file', parentitemid: 'drive1!root', spaceid: 'drive1'},
        });

        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive1', '/');
        // One trash directory per user: fetched once, for the personal
        // drive — never the trash-bin of the event's own drive.
        expect(fetchTrash).toHaveBeenCalledTimes(1);
        expect(fetchTrash).toHaveBeenCalledWith(serverUrl, 'drive1');
    });

    it('item-favorite-added refetches the parent folder and the favorites list', async () => {
        await seedResource({remoteId: 'drive1!root', driveId: 'drive1', path: '/'});

        await handleServerEvent(serverUrl, {
            type: 'item-favorite-added',
            data: {itemid: 'drive1!file', parentitemid: 'drive1!root', spaceid: 'drive1'},
        });

        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive1', '/');
        expect(fetchFavorites).toHaveBeenCalledWith(serverUrl);
    });

    it('falls back to the event space root when neither parent nor item is cached', async () => {
        await seedDrive({id: 'drive1'});

        await handleServerEvent(serverUrl, {
            type: 'folder-created',
            data: {itemid: 'drive1!newFolder', parentitemid: 'drive1!root', spaceid: 'drive1'},
        });

        expect(fetchResourcesByPath).toHaveBeenCalledTimes(1);
        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive1', '/');
    });

    it('does nothing for a file event whose folder cannot be resolved', async () => {
        await handleServerEvent(serverUrl, {
            type: 'folder-created',
            data: {itemid: 'drive9!newFolder', parentitemid: 'drive9!root', spaceid: 'drive9'},
        });

        expect(fetchResourcesByPath).not.toHaveBeenCalled();
    });

    it('share-created refetches the shared-with-me and shared-by-me lists into the database', async () => {
        await handleServerEvent(serverUrl, {
            type: 'share-created',
            data: {itemid: 'drive1!file', spaceid: 'drive1'},
        });

        expect(fetchSharedWithMe).toHaveBeenCalledWith(serverUrl);
        expect(fetchSharedByMe).toHaveBeenCalledWith(serverUrl);
        expect(fetchResourcesByPath).not.toHaveBeenCalled();
    });

    it('link-created refetches the share lists into the database', async () => {
        await handleServerEvent(serverUrl, {
            type: 'link-created',
            data: {itemid: 'drive1!file', spaceid: 'drive1'},
        });

        expect(fetchSharedByMe).toHaveBeenCalledWith(serverUrl);
    });

    it('space-created refetches the drives', async () => {
        await handleServerEvent(serverUrl, {type: 'space-created', data: {itemid: 'drive2', spaceid: 'drive2'}});

        expect(fetchDrives).toHaveBeenCalledWith(serverUrl);
    });

    it('notification without an id is ignored; with an id it shows a message', async () => {
        await handleServerEvent(serverUrl, {type: 'userlog-notification', data: {subject: 'Hi'}});
        expect(showMessage).not.toHaveBeenCalled();

        await handleServerEvent(serverUrl, {
            type: 'userlog-notification',
            data: {notification_id: 'n1', subject: 'Shared', message: 'a/file.txt'},
        });
        expect(showMessage).toHaveBeenCalledWith({title: 'Shared', desc: 'a/file.txt'});
    });

    it('backchannel-logout tears the session down locally without a server logout call', async () => {
        await handleServerEvent(serverUrl, {type: 'backchannel-logout', data: {}});

        expect(logout).toHaveBeenCalledWith(serverUrl, undefined, {skipServerLogout: true});
    });
});
