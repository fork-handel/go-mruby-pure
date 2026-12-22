import TestHelper from '@test/test_helper';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getDriveById, queryAllDrives} from '@plaatfm/core/queries/servers/drive';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {
    addSpace,
    createDrive,
    createDriveFromResources,
    deleteDrive,
    deleteSpaceImage,
    disableDrive,
    duplicateDrive,
    editSpaceReadme,
    fetchAllDrives,
    fetchDriveById,
    fetchDrives,
    fetchImageFile,
    restoreDrive,
    setSpaceIcon,
    setSpaceImage,
    setSpaceReadme,
    updateDrive,
} from '@plaatfm/core/commands/remote/drive';
import {invite} from '@plaatfm/core/commands/remote/share';
import {defaultAppFor} from '@plaatfm/core/utils/file_claims';
import {navigateToExtensionApp} from '@plaatfm/core/utils/navigation';
import {emojiToImage} from '@plaatfm/core/utils/emoji_image';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';
import type {Resource} from '@plaatfm/core/client/rest/webdav';


jest.mock('@/extensions/claims', () => ({
    internalClaims: () => [],
    manifestClaims: () => [],
    officeClaims: () => [],
}));
jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/commands/remote/share');
jest.mock('@plaatfm/core/utils/file_claims');
jest.mock('@plaatfm/core/utils/navigation');
jest.mock('@plaatfm/core/utils/emoji_image');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'baseHandler.test.com';
const drive = TestHelper.fakeDrive({id: 'd1', name: 'Drive', driveType: 'personal'});
let database: Database;
let operator: ServerDataOperator;

const mockClient = {
    getDrives: jest.fn(),
    getAllDrives: jest.fn(),
    getDrive: jest.fn(),
    createDrive: jest.fn(),
    updateDrive: jest.fn(),
    disableDrive: jest.fn(),
    deleteDrive: jest.fn(),
    restoreDrive: jest.fn(),
    mkcol: jest.fn(),
    list: jest.fn(),
    copyCrossDrive: jest.fn(),
    putFile: jest.fn(),
    stat: jest.fn(),
    remove: jest.fn(),
    getBytes: jest.fn(),
};

beforeAll(() => {
    // @ts-ignore
    NetworkManager.getClient = () => mockClient;
});

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
    ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('fetchDrives', () => {
    it('should fetch drives successfully', async () => {
        mockClient.getDrives.mockResolvedValue([drive]);

        const result = await fetchDrives(serverUrl);

        expect(mockClient.getDrives).toHaveBeenCalledWith();
        expect(result).toEqual({drives: [drive]});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should prune drives the server no longer reports', async () => {
        await operator.handleDrives({drives: [{id: 'd-stale', name: 'Stale'}], prepareRecordsOnly: false});
        mockClient.getDrives.mockResolvedValue([drive]);

        const result = await fetchDrives(serverUrl);

        expect(mockClient.getDrives).toHaveBeenCalledWith();
        expect(result.error).toBeUndefined();
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during fetchDrives', async () => {
        const error = new Error('Test error');
        mockClient.getDrives.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchDrives(serverUrl);

        expect(mockClient.getDrives).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchDrives', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchAllDrives', () => {
    it('should fetch all drives successfully', async () => {
        mockClient.getAllDrives.mockResolvedValue([drive]);

        const result = await fetchAllDrives(serverUrl);

        expect(mockClient.getAllDrives).toHaveBeenCalledWith();
        expect(result).toEqual({drives: [drive]});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during fetchAllDrives', async () => {
        const error = new Error('Test error');
        mockClient.getAllDrives.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchAllDrives(serverUrl);

        expect(mockClient.getAllDrives).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchAllDrives', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchDriveById', () => {
    it('should fetch a drive successfully', async () => {
        mockClient.getDrive.mockResolvedValue(drive);

        const result = await fetchDriveById(serverUrl, 'd1');

        expect(mockClient.getDrive).toHaveBeenCalledWith('d1');
        expect(result).toEqual({drive});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during fetchDriveById', async () => {
        const error = new Error('Test error');
        mockClient.getDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchDriveById(serverUrl, 'd1');

        expect(mockClient.getDrive).toHaveBeenCalledWith('d1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchDriveById', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('createDrive', () => {
    it('should create a drive successfully', async () => {
        mockClient.createDrive.mockResolvedValue(drive);

        const result = await createDrive(serverUrl, {name: 'Drive'});

        expect(mockClient.createDrive).toHaveBeenCalledWith({name: 'Drive'});
        expect(result).toEqual({drive});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during createDrive', async () => {
        const error = new Error('Test error');
        mockClient.createDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await createDrive(serverUrl, {name: 'Drive'});

        expect(mockClient.createDrive).toHaveBeenCalledWith({name: 'Drive'});
        expect(logDebug).toHaveBeenCalledWith('error on createDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('updateDrive', () => {
    it('should update a drive successfully', async () => {
        mockClient.updateDrive.mockResolvedValue(drive);

        const result = await updateDrive(serverUrl, 'd1', {name: 'Renamed'});

        expect(mockClient.updateDrive).toHaveBeenCalledWith('d1', {name: 'Renamed'});
        expect(result).toEqual({drive});
    });

    it('should handle error during updateDrive', async () => {
        const error = new Error('Test error');
        mockClient.updateDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await updateDrive(serverUrl, 'd1', {name: 'Renamed'});

        expect(mockClient.updateDrive).toHaveBeenCalledWith('d1', {name: 'Renamed'});
        expect(logDebug).toHaveBeenCalledWith('error on updateDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('disableDrive', () => {
    it('should disable a drive successfully', async () => {
        await operator.handleDrives({drives: [drive], prepareRecordsOnly: false});
        mockClient.disableDrive.mockResolvedValue(undefined);

        await disableDrive(serverUrl, 'd1');

        expect(mockClient.disableDrive).toHaveBeenCalledWith('d1');
        expect((await getDriveById(database, 'd1'))?.rootDeletedState).toBe('trashed');
    });

    it('should handle error during disableDrive', async () => {
        const error = new Error('Test error');
        mockClient.disableDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await disableDrive(serverUrl, 'd1');

        expect(mockClient.disableDrive).toHaveBeenCalledWith('d1');
        expect(logDebug).toHaveBeenCalledWith('error on disableDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('deleteDrive', () => {
    it('should delete a drive successfully', async () => {
        await operator.handleDrives({drives: [drive], prepareRecordsOnly: false});
        mockClient.deleteDrive.mockResolvedValue(undefined);

        await deleteDrive(serverUrl, 'd1');

        expect(mockClient.deleteDrive).toHaveBeenCalledWith('d1');
        expect(await getDriveById(database, 'd1')).toBeUndefined();
    });

    it('should handle error during deleteDrive', async () => {
        const error = new Error('Test error');
        mockClient.deleteDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await deleteDrive(serverUrl, 'd1');

        expect(mockClient.deleteDrive).toHaveBeenCalledWith('d1');
        expect(logDebug).toHaveBeenCalledWith('error on deleteDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('restoreDrive', () => {
    it('should restore a drive successfully', async () => {
        mockClient.restoreDrive.mockResolvedValue(drive);

        const result = await restoreDrive(serverUrl, 'd1', 'Drive');

        expect(mockClient.restoreDrive).toHaveBeenCalledWith('d1', 'Drive');
        expect(result).toEqual({drive});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during restoreDrive', async () => {
        const error = new Error('Test error');
        mockClient.restoreDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await restoreDrive(serverUrl, 'd1', 'Drive');

        expect(mockClient.restoreDrive).toHaveBeenCalledWith('d1', 'Drive');
        expect(logDebug).toHaveBeenCalledWith('error on restoreDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('setSpaceReadme', () => {
    it('should write .space/readme.md and point the readme special folder at it', async () => {
        mockClient.mkcol.mockResolvedValue(undefined);
        mockClient.putFile.mockResolvedValue(undefined);
        mockClient.stat.mockResolvedValue({id: 'readme-id', path: '/.space/readme.md'});
        mockClient.updateDrive.mockResolvedValue({id: 'd1'});
        mockClient.getDrives.mockResolvedValue([drive]);

        const result = await setSpaceReadme(serverUrl, 'd1', 'hello');

        expect(mockClient.putFile).toHaveBeenCalledWith('d1', '/.space/readme.md', 'hello', 'text/markdown', {
            overwrite: true,
        });
        expect(mockClient.updateDrive).toHaveBeenCalledWith('d1', {
            special: [{specialFolder: {name: 'readme'}, id: 'readme-id'}],
        });
        expect(result).toEqual({readme: {id: 'readme-id', path: '/.space/readme.md'}});
    });

    it('should handle error during setSpaceReadme', async () => {
        const error = new Error('Test error');
        mockClient.mkcol.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await setSpaceReadme(serverUrl, 'd1', 'hello');

        expect(logDebug).toHaveBeenCalledWith('error on ensureMetaFolder', 'Full error message');
        expect(logDebug).toHaveBeenCalledWith('error on setSpaceReadme', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('editSpaceReadme', () => {
    it('should open the existing readme without writing over it', async () => {
        mockClient.stat.mockResolvedValue({id: 'readme-id', path: '/.space/readme.md'});
        (defaultAppFor as jest.Mock).mockReturnValue({routeName: 'text-editor'});

        const result = await editSpaceReadme(serverUrl, 'd1', 'project/space');

        expect(mockClient.putFile).not.toHaveBeenCalled();
        expect(navigateToExtensionApp).toHaveBeenCalledWith('text-editor', 'project/space', '/.space/readme.md');
        expect(result).toEqual({readme: {id: 'readme-id', path: '/.space/readme.md'}});
    });

    it('should create an empty readme first when there is none', async () => {
        mockClient.stat
            .mockRejectedValueOnce({statusCode: 404})
            .mockResolvedValue({id: 'new-id', path: '/.space/readme.md'});
        mockClient.mkcol.mockResolvedValue(undefined);
        mockClient.putFile.mockResolvedValue(undefined);
        mockClient.updateDrive.mockResolvedValue({id: 'd1'});
        mockClient.getDrives.mockResolvedValue([drive]);
        (defaultAppFor as jest.Mock).mockReturnValue({routeName: 'text-editor'});

        await editSpaceReadme(serverUrl, 'd1', 'project/space');

        expect(mockClient.putFile).toHaveBeenCalledWith('d1', '/.space/readme.md', '', 'text/markdown', {
            overwrite: true,
        });
        expect(navigateToExtensionApp).toHaveBeenCalledWith('text-editor', 'project/space', '/.space/readme.md');
    });

    it('should handle error during editSpaceReadme', async () => {
        const error = {statusCode: 500};
        mockClient.stat.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await editSpaceReadme(serverUrl, 'd1', 'project/space');

        expect(logDebug).toHaveBeenCalledWith('error on editSpaceReadme', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('setSpaceImage', () => {
    it('should write .space/image.png and point the image special folder at it', async () => {
        const content = new Blob(['x']);
        mockClient.mkcol.mockResolvedValue(undefined);
        mockClient.putFile.mockResolvedValue(undefined);
        mockClient.stat.mockResolvedValue({id: 'image-id'});
        mockClient.updateDrive.mockResolvedValue({id: 'd1'});
        mockClient.getDrives.mockResolvedValue([drive]);

        const result = await setSpaceImage(serverUrl, 'd1', content);

        expect(mockClient.putFile).toHaveBeenCalledWith(
            'd1',
            '/.space/image.png',
            content,
            'application/offset+octet-stream',
            {overwrite: true},
        );
        expect(mockClient.updateDrive).toHaveBeenCalledWith('d1', {
            special: [{specialFolder: {name: 'image'}, id: 'image-id'}],
        });
        expect(result).toEqual({image: {id: 'image-id'}});
    });

    it('should handle error during setSpaceImage', async () => {
        const error = new Error('Test error');
        mockClient.mkcol.mockResolvedValue(undefined);
        mockClient.putFile.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await setSpaceImage(serverUrl, 'd1', new Blob(['x']));

        expect(logDebug).toHaveBeenCalledWith('error on setSpaceImage', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('setSpaceIcon', () => {
    it('should render the emoji and set it as the space image', async () => {
        const rendered = new Blob(['png']);
        (emojiToImage as jest.Mock).mockResolvedValue(rendered);
        mockClient.mkcol.mockResolvedValue(undefined);
        mockClient.putFile.mockResolvedValue(undefined);
        mockClient.stat.mockResolvedValue({id: 'image-id'});
        mockClient.updateDrive.mockResolvedValue({id: 'd1'});
        mockClient.getDrives.mockResolvedValue([drive]);

        await setSpaceIcon(serverUrl, 'd1', '🚀');

        expect(emojiToImage).toHaveBeenCalledWith('🚀');
        expect(mockClient.putFile).toHaveBeenCalledWith('d1', '/.space/image.png', rendered, expect.any(String), {
            overwrite: true,
        });
    });

    it('should handle error during setSpaceIcon', async () => {
        const error = new Error('Test error');
        (emojiToImage as jest.Mock).mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await setSpaceIcon(serverUrl, 'd1', '🚀');

        expect(logDebug).toHaveBeenCalledWith('error on setSpaceIcon', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('deleteSpaceImage', () => {
    it('should remove .space/image.png and clear the image special folder', async () => {
        mockClient.remove.mockResolvedValue(undefined);
        mockClient.updateDrive.mockResolvedValue({id: 'd1'});
        mockClient.getDrives.mockResolvedValue([drive]);

        const result = await deleteSpaceImage(serverUrl, 'd1');

        expect(mockClient.remove).toHaveBeenCalledWith('d1', '/.space/image.png');
        expect(mockClient.updateDrive).toHaveBeenCalledWith('d1', {
            special: [{specialFolder: {name: 'image'}, id: null}],
        });
        expect(result).toEqual({driveId: 'd1'});
    });

    it('should handle error during deleteSpaceImage', async () => {
        const error = new Error('Test error');
        mockClient.remove.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await deleteSpaceImage(serverUrl, 'd1');

        expect(logDebug).toHaveBeenCalledWith('error on deleteSpaceImage', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchImageFile', () => {
    it('should return the image as a File', async () => {
        mockClient.getBytes.mockResolvedValue({bytes: new Uint8Array([1, 2, 3])});

        const result = await fetchImageFile(serverUrl, 'd1', '/a.png', 'a.png', 'image/png');

        expect(mockClient.getBytes).toHaveBeenCalledWith('d1', '/a.png');
        expect((result as {file: File}).file.name).toBe('a.png');
        expect((result as {file: File}).file.type).toBe('image/png');
    });

    it('should handle error during fetchImageFile', async () => {
        const error = new Error('Test error');
        mockClient.getBytes.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchImageFile(serverUrl, 'd1', '/a.png', 'a.png', 'image/png');

        expect(logDebug).toHaveBeenCalledWith('error on fetchImageFile', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('addSpace', () => {
    const created = TestHelper.fakeDrive({id: 'new', name: 'New', driveType: 'project'});

    it('should create just the space when there are no options', async () => {
        mockClient.createDrive.mockResolvedValue(created);

        const result = await addSpace(serverUrl, 'New');

        expect(mockClient.createDrive).toHaveBeenCalledWith({name: 'New'});
        expect(mockClient.putFile).not.toHaveBeenCalled();
        expect(invite).not.toHaveBeenCalled();
        expect(result).toEqual({drive: created, failures: []});
    });

    it('should apply the subtitle, quota, description, image and members', async () => {
        mockClient.createDrive.mockResolvedValue(created);
        mockClient.mkcol.mockResolvedValue(undefined);
        mockClient.putFile.mockResolvedValue(undefined);
        mockClient.stat.mockResolvedValue({id: 'file-id'});
        mockClient.updateDrive.mockResolvedValue({id: 'new'});
        mockClient.getDrives.mockResolvedValue([created]);
        (invite as jest.Mock).mockResolvedValue({permissions: []});

        const result = await addSpace(serverUrl, 'New', {
            subtitle: 'sub',
            quota: 5,
            description: 'about',
            image: new Blob(['x']),
            members: [{id: 'u1', displayName: 'Ann', shareType: 'user', roleId: 'manager'}],
        });

        expect(mockClient.createDrive).toHaveBeenCalledWith({name: 'New', description: 'sub', quota: {total: 5}});
        expect(mockClient.putFile).toHaveBeenCalledWith('new', '/.space/readme.md', 'about', 'text/markdown', {
            overwrite: true,
        });
        expect(invite).toHaveBeenCalledWith(
            serverUrl,
            'new',
            undefined,
            [{objectId: 'u1', '@libre.graph.recipient.type': 'user'}],
            ['manager'],
        );
        expect((result as {failures: string[]}).failures).toEqual([]);
    });

    it('should keep the space and report the members that could not be added', async () => {
        mockClient.createDrive.mockResolvedValue(created);
        (invite as jest.Mock).mockResolvedValue({error: new Error('no')});

        const result = await addSpace(serverUrl, 'New', {
            members: [{id: 'u1', displayName: 'Ann', shareType: 'user', roleId: 'manager'}],
        });

        expect((result as {failures: string[]}).failures).toEqual(['These members could not be added: Ann.']);
        expect((result as {drive: unknown}).drive).toEqual(created);
    });

    it('should return the error when the space cannot be created', async () => {
        const error = new Error('Test error');
        mockClient.createDrive.mockRejectedValue(error);

        const result = await addSpace(serverUrl, 'New');

        expect(result).toEqual({error});
        expect(invite).not.toHaveBeenCalled();
    });
});

describe('createDriveFromResources', () => {
    const created = TestHelper.fakeDrive({id: 'from-sel', name: 'From selection', driveType: 'project'});
    const file = {name: 'a.txt', path: '/a.txt', type: 'file'} as Resource;

    it('should create the space and copy the selection into it', async () => {
        mockClient.createDrive.mockResolvedValue(created);
        mockClient.copyCrossDrive.mockResolvedValue(undefined);
        mockClient.getDrives.mockResolvedValue([created]);

        const result = await createDriveFromResources(serverUrl, 'd1', [file], 'From selection');

        expect(mockClient.createDrive).toHaveBeenCalledWith({name: 'From selection'});
        expect(mockClient.copyCrossDrive).toHaveBeenCalledWith('d1', '/a.txt', 'from-sel', '/a.txt');
        expect(result).toEqual({drive: created, errors: []});
    });

    it('should copy the contents of a single folder instead of the folder', async () => {
        mockClient.list.mockResolvedValue({children: [file]});
        mockClient.createDrive.mockResolvedValue(created);
        mockClient.copyCrossDrive.mockResolvedValue(undefined);
        mockClient.getDrives.mockResolvedValue([created]);

        await createDriveFromResources(
            serverUrl,
            'd1',
            [{name: 'dir', path: '/dir', type: 'folder'} as Resource],
            'From selection',
        );

        expect(mockClient.list).toHaveBeenCalledWith('d1', '/dir');
        expect(mockClient.copyCrossDrive).toHaveBeenCalledWith('d1', '/a.txt', 'from-sel', '/a.txt');
    });

    it('should keep the space and report the items that failed to copy', async () => {
        const error = new Error('copy failed');
        mockClient.createDrive.mockResolvedValue(created);
        mockClient.copyCrossDrive.mockRejectedValue(error);
        mockClient.getDrives.mockResolvedValue([created]);

        const result = await createDriveFromResources(serverUrl, 'd1', [file], 'From selection');

        expect(result).toEqual({drive: created, errors: [error]});
    });

    it('should handle error during createDriveFromResources', async () => {
        const error = new Error('Test error');
        mockClient.createDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await createDriveFromResources(serverUrl, 'd1', [file], 'From selection');

        expect(logDebug).toHaveBeenCalledWith('error on createDriveFromResources', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('duplicateDrive', () => {
    const source = TestHelper.fakeDrive({id: 'src', name: 'Space', driveType: 'project'});
    const copy = TestHelper.fakeDrive({id: 'copy', name: 'Space (1)', driveType: 'project'});

    it('should create a copy under a free name and copy every root child', async () => {
        mockClient.getDrives.mockResolvedValue([source]);
        mockClient.createDrive.mockResolvedValue(copy);
        mockClient.list.mockResolvedValue({children: [{name: 'a', path: '/a'}]});
        mockClient.copyCrossDrive.mockResolvedValue(undefined);

        const result = await duplicateDrive(serverUrl, source);

        expect(mockClient.createDrive).toHaveBeenCalledWith(expect.objectContaining({name: 'Space (1)'}));
        expect(mockClient.copyCrossDrive).toHaveBeenCalledWith('src', '/a', 'copy', '/a');
        expect(result).toEqual({drive: copy, name: 'Space (1)', errors: []});
    });

    it('should keep the copy and report the children that failed', async () => {
        const error = new Error('copy failed');
        mockClient.getDrives.mockResolvedValue([source]);
        mockClient.createDrive.mockResolvedValue(copy);
        mockClient.list.mockResolvedValue({children: [{name: 'a', path: '/a'}]});
        mockClient.copyCrossDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await duplicateDrive(serverUrl, source);

        expect((result as {errors: unknown[]}).errors).toEqual([error]);
        expect(logDebug).toHaveBeenCalledWith('error on duplicateDrive', 'Full error message');
    });

    it('should handle error during duplicateDrive', async () => {
        const error = new Error('Test error');
        mockClient.getDrives.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await duplicateDrive(serverUrl, source);

        expect(logDebug).toHaveBeenCalledWith('error on duplicateDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});
