import {resourceModelToResource, shareItemToResource, sortResources} from '@plaatfm/core/utils/resources';

describe('resourceModelToResource', () => {
    it('maps core fields and prefers raw json for webdav-only fields', () => {
        const model = {
            id: 'local-id',
            remoteId: 'remote-1',
            driveId: 'drive-1',
            parentRemoteId: 'parent-1',
            path: '/Docs/file.txt',
            name: 'file.txt',
            mimeType: 'text/plain',
            isFolder: false,
            size: 12,
            lastModifiedDateTime: Date.parse('2026-01-01T00:00:00Z'),
            etag: '"etag"',
            createdBy: {id: 'u1', displayName: 'User'},
            isFavorite: true,
            tags: ['a'],
            hidden: false,
            clientSynchronize: true,
            downloadUrl: 'https://example.test/dl',
            audio: undefined,
            image: undefined,
            photo: undefined,
            location: undefined,
            motionPhoto: undefined,
            livePhoto: undefined,
            rawJson: JSON.stringify({
                id: 'remote-1',
                permissions: 'RDNV',
                mtime: 'Thu, 01 Jan 2026 00:00:00 GMT',
                favorite: true,
                shareTypes: [3],
            }),
        } as any;

        const resource = resourceModelToResource(model);
        expect(resource).toMatchObject({
            id: 'remote-1',
            driveId: 'drive-1',
            name: 'file.txt',
            path: '/Docs/file.txt',
            type: 'file',
            mime: 'text/plain',
            permissions: 'RDNV',
            favorite: true,
            shareTypes: [3],
            size: 12,
        });
        // Share/trash markers must be absent (not just undefined) so
        // Object.hasOwn-based domain predicates don't misclassify resources.
        expect('sharedWith' in resource).toBe(false);
        expect('sharedBy' in resource).toBe(false);
        expect('deletedAt' in resource).toBe(false);
    });

    it('includes share/trash markers only when present', () => {
        const model = {
            id: 'local-id',
            remoteId: 'remote-2',
            driveId: 'drive-1',
            path: '/Docs/shared.txt',
            name: 'shared.txt',
            isFolder: false,
            deletedState: 'trashed',
            deleted: {at: '2026-01-02T00:00:00Z'},
            rawJson: JSON.stringify({
                sharedWith: [{id: 'u2', displayName: 'Other', shareType: 0}],
                sharedBy: [{id: 'u1', displayName: 'Owner'}],
            }),
        } as any;

        const resource = resourceModelToResource(model);
        expect(resource.sharedWith).toEqual([{id: 'u2', displayName: 'Other', shareType: 0}]);
        expect(resource.sharedBy).toEqual([{id: 'u1', displayName: 'Owner'}]);
        expect(resource.deletedAt).toBe('2026-01-02T00:00:00Z');
    });
});

describe('shareItemToResource', () => {
    const jailItem = (synchronize: boolean): Record<string, any> => ({
        id: 'jail-item-1',
        name: 'Shared Folder',
        parentReference: {driveId: 'personal-drive-1', id: 'jail-root'},
        '@client.synchronize': synchronize,
        '@UI.Hidden': false,
        remoteItem: {
            id: 'remote-folder-1',
            name: 'Shared Folder',
            folder: {},
            size: 42,
            file: {mimeType: 'httpd/unix-directory'},
            permissions: [
                {
                    grantedToV2: {user: {id: 'recipient-1', displayName: 'Recipient'}},
                    invitation: {invitedBy: {user: {id: 'owner-1', displayName: 'Owner'}}},
                },
                {
                    grantedToV2: {group: {id: 'group-1', displayName: 'Team'}},
                    invitation: {invitedBy: {user: {id: 'owner-1', displayName: 'Owner'}}},
                },
            ],
        },
    });

    it('carries the jail driveId, sync flag, and remote id the sync actions gate on (spec 14.3)', () => {
        const resource = shareItemToResource(jailItem(false));
        expect(resource).toMatchObject({
            id: 'jail-item-1',
            fileId: 'remote-folder-1',
            driveId: 'personal-drive-1',
            name: 'Shared Folder',
            path: '/Shared Folder',
            type: 'folder',
            syncEnabled: false,
            permissions: '',
        });
        expect(resource.sharedWith).toEqual([
            {id: 'recipient-1', displayName: 'Recipient', shareType: 0},
            {id: 'group-1', displayName: 'Team', shareType: 1},
        ]);
        // Duplicate inviters collapse to one sharedBy entry.
        expect(resource.sharedBy).toEqual([{id: 'owner-1', displayName: 'Owner'}]);
        expect(resource.shareTypes).toEqual([0, 1]);
    });

    it('reports syncEnabled true for an auto-accepted share (spec 14.2)', () => {
        expect(shareItemToResource(jailItem(true)).syncEnabled).toBe(true);
    });

    it('maps guest and federated recipients to their share types', () => {
        const item = jailItem(false);
        item.remoteItem.permissions = [
            {grantedToV2: {user: {id: 'guest-1', displayName: 'Guest', '@libre.graph.userType': 'Guest'}}},
            {
                grantedToV2: {
                    user: {id: 'remote-1', displayName: 'Remote', '@libre.graph.userType': 'Federated'},
                },
            },
        ];
        expect(shareItemToResource(item).sharedWith).toEqual([
            {id: 'guest-1', displayName: 'Guest', shareType: 4},
            {id: 'remote-1', displayName: 'Remote', shareType: 6},
        ]);
    });

    it('omits share markers entirely when the remote item carries no permissions', () => {
        const item = jailItem(false);
        item.remoteItem.permissions = [];
        const resource = shareItemToResource(item);
        // Absent keys, not undefined: the domain predicates classify by
        // key presence (Object.hasOwn).
        expect('sharedWith' in resource).toBe(false);
        expect('sharedBy' in resource).toBe(false);
        expect('shareTypes' in resource).toBe(false);
    });
});

describe('sortResources', () => {
    it('sorts folders first then by name', () => {
        const items = [
            {name: 'b.txt', type: 'file', size: 1, mtime: 'Thu, 01 Jan 2026 00:00:00 GMT'},
            {name: 'a', type: 'folder', size: 0, mtime: 'Thu, 01 Jan 2026 00:00:00 GMT'},
            {name: 'a.txt', type: 'file', size: 1, mtime: 'Thu, 01 Jan 2026 00:00:00 GMT'},
        ] as any;

        expect(sortResources(items, 'name', 'asc').map((r) => r.name)).toEqual(['a', 'a.txt', 'b.txt']);
    });
});
