import {SPACE_ACTIONS} from '@/actions/spaces';
import {disableFakeTimers, enableFakeTimers, flushAllTimers} from '@test/timer_helpers';
import type {ActionContext, FileAction} from '@/actions/types';
import {GraphSharePermission} from '@/api/domain';
import type {Drive} from '@/api/rest/types';
import type {Resource} from '@/api/rest/webdav';

// The catalogue imports the modals and the client singletons it runs against.
// Only the enable predicates are under test here, so stand them in.
jest.mock('@/components/logged_in/modals/EmojiPickerModal', () => ({__esModule: true, default: () => null}));
jest.mock('@/components/logged_in/spaces/QuotaModal', () => ({__esModule: true, default: () => null}));
jest.mock('@/components/logged_in/spaces/SpaceImageModal', () => ({__esModule: true, default: () => null}));
jest.mock('@/components/logged_in/files/modals/CreateSpaceModal', () => ({__esModule: true, default: () => null}));
jest.mock('@/upload/resolveConflicts', () => ({dedupeName: (name: string) => name}));
jest.mock('@/commands/remote/drive', () => ({
    fetchDrives: jest.fn(),
    createDrive: jest.fn(async () => ({})),
    updateDrive: jest.fn(async () => ({})),
    disableDrive: jest.fn(async () => ({})),
    deleteDrive: jest.fn(async () => ({})),
    restoreDrive: jest.fn(async () => ({})),
}));
jest.mock('@/database/manager', () => ({__esModule: true, default: {getActiveServerUrl: jest.fn()}}));
jest.mock('@/managers/network_manager', () => ({__esModule: true, default: {getClient: jest.fn()}}));

import {fetchDrives} from '@/commands/remote/drive';
import DatabaseManager from '@/database/manager';
import NetworkManager from '@/managers/network_manager';

const action = (id: string): FileAction => {
    const found = SPACE_ACTIONS.find((a) => a.id === id);
    if (!found) throw new Error(`no space action ${id}`);
    return found;
};

const projectDrive = (overrides: Partial<Drive> = {}): Drive => ({
    id: 'drive1',
    name: 'Project',
    driveType: 'project',
    driveAlias: 'project',
    quota: {total: 1000},
    root: {
        id: 'root1',
        permissions: [
            {
                '@libre.graph.permissions.actions': [
                    GraphSharePermission.createUpload,
                    GraphSharePermission.createChildren,
                    GraphSharePermission.createPermissions,
                    GraphSharePermission.deletePermissions,
                    GraphSharePermission.readPermissions,
                ],
            },
        ],
    },
    special: [{id: 'image-file', specialFolder: {name: 'image'}}],
    ...overrides,
});

const imageResource = (overrides: Partial<Resource> = {}): Resource => ({
    id: 'res1',
    name: 'photo.png',
    path: '/photo.png',
    type: 'file',
    size: 1,
    mtime: '',
    permissions: '',
    favorite: false,
    mime: 'image/png',
    hasPreview: true,
    ...overrides,
});

const context = (overrides: Partial<ActionContext> = {}): ActionContext => ({
    serverUrl: 'https://cloud.example.com',
    driveId: 'drive1',
    path: '/',
    resources: [],
    navigate: jest.fn(),
    prompt: jest.fn(),
    confirm: jest.fn(),
    ...overrides,
});

describe('SPACE_ACTIONS', () => {
    it('gates on the drive the context carries', () => {
        expect(action('space-rename').isEnabled(context({drive: projectDrive()}))).toBe(true);
        // No drive in the context is "not a space", not "allowed".
        expect(action('space-rename').isEnabled(context())).toBe(false);
    });

    it('offers rename only when the space grants update permission', () => {
        const readOnly = projectDrive({
            root: {
                id: 'root1',
                permissions: [{'@libre.graph.permissions.actions': [GraphSharePermission.readBasic]}],
            },
        });
        expect(action('space-rename').isEnabled(context({drive: readOnly}))).toBe(false);
    });

    it('duplicates enabled project spaces only', () => {
        expect(action('space-duplicate').isEnabled(context({drive: projectDrive()}))).toBe(true);
        expect(action('space-duplicate').isEnabled(context())).toBe(false);
        expect(action('space-duplicate').isEnabled(context({drive: projectDrive({driveType: 'personal'})}))).toBe(
            false,
        );
        expect(
            action('space-duplicate').isEnabled(context({drive: projectDrive({root: {deleted: {state: 'trashed'}}})})),
        ).toBe(false);
    });

    it('deletes the image only when the space has one', () => {
        expect(action('space-delete-image').isEnabled(context({drive: projectDrive()}))).toBe(true);
        expect(action('space-delete-image').isEnabled(context({drive: projectDrive({special: []})}))).toBe(false);
        expect(action('space-delete-image').isEnabled(context())).toBe(false);
    });

    it('sets an existing image as the space image only for one previewable image', () => {
        expect(
            action('space-set-image').isEnabled(context({drive: projectDrive(), resources: [imageResource()]})),
        ).toBe(true);

        expect(
            action('space-set-image').isEnabled(
                context({drive: projectDrive(), resources: [imageResource({mime: 'text/plain'})]}),
            ),
        ).toBe(false);
        expect(
            action('space-set-image').isEnabled(
                context({drive: projectDrive(), resources: [imageResource({hasPreview: false})]}),
            ),
        ).toBe(false);
        expect(
            action('space-set-image').isEnabled(
                context({drive: projectDrive(), resources: [imageResource(), imageResource()]}),
            ),
        ).toBe(false);
        expect(action('space-set-image').isEnabled(context({resources: [imageResource()]}))).toBe(false);
    });

    it('duplicates the contents and re-points the special folders', async () => {
        // The success message schedules its 5s auto-dismiss timer.
        enableFakeTimers();
        try {
            const client = {
                getDrives: jest.fn().mockResolvedValue([{id: 'drive1', name: 'Project', driveType: 'project'}]),
                createDrive: jest.fn().mockResolvedValue({id: 'copy1'}),
                list: jest.fn().mockImplementation((_driveId: string, path: string) =>
                    Promise.resolve({
                        children:
                            path === '/'
                                ? [{id: 'child1', path: '/a.txt'}]
                                : [{id: 'image-file', path: '/.space/image.png'}],
                    }),
                ),
                copyCrossDrive: jest.fn().mockResolvedValue(undefined),
                stat: jest.fn().mockResolvedValue({id: 'image-copy'}),
                updateDrive: jest.fn().mockResolvedValue({}),
            };
            (DatabaseManager.getActiveServerUrl as jest.Mock).mockResolvedValue('https://cloud.example.com');
            (NetworkManager.getClient as jest.Mock).mockReturnValue(client);

            await action('space-duplicate').run(context({drive: projectDrive()}));

            expect(client.createDrive).toHaveBeenCalledWith({
                name: 'Project',
                description: undefined,
                quota: {total: 1000},
            });
            expect(client.copyCrossDrive).toHaveBeenCalledWith('drive1', '/a.txt', 'copy1', '/a.txt');
            expect(client.updateDrive).toHaveBeenCalledWith('copy1', {
                special: [{specialFolder: {name: 'image'}, id: 'image-copy'}],
            });
            expect(fetchDrives).toHaveBeenCalledWith('https://cloud.example.com');
        } finally {
            await flushAllTimers();
            disableFakeTimers();
        }
    });
});
