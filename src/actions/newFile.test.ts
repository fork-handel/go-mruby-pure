import {newFileActions, uploadMenuActions} from '@/actions/newFile';
import type {ActionContext} from '@/actions/types';

// The action reads siblings/current folder from the local database and writes
// through the network client; stand both in, following spaces.test.ts.
jest.mock('@/commands/remote/resource', () => ({fetchResourcesByPath: jest.fn(async () => undefined)}));
jest.mock('@/queries/servers/drive', () => ({getDriveById: jest.fn(async () => undefined)}));
jest.mock('@/queries/servers/resource', () => ({
    queryResourcesByParentPath: jest.fn(),
    queryResourcesByPath: jest.fn(),
}));
jest.mock('@/store/messages_store', () => ({
    showErrorMessage: jest.fn(),
    showMessage: jest.fn(),
}));
jest.mock('@/store/apps_store', () => ({getAppsState: jest.fn()}));
jest.mock('@plaatfm/extension-system/vault', () => ({isInsideVault: jest.fn(() => false)}));
jest.mock('@/database/manager', () => ({
    __esModule: true,
    default: {
        getActiveServerUrl: jest.fn(async () => 'https://example.test'),
        getServerDatabaseAndOperator: jest.fn(() => ({database: {}})),
    },
}));
jest.mock('@/managers/network_manager', () => ({__esModule: true, default: {getClient: jest.fn()}}));

import {queryResourcesByParentPath, queryResourcesByPath} from '@/queries/servers/resource';
import {getAppsState} from '@/store/apps_store';
import {showErrorMessage} from '@/store/messages_store';
import NetworkManager from '@/managers/network_manager';

const putFile = jest.fn(async () => undefined);

const siblingModel = {name: 'taken.txt', path: '/taken.txt', isFolder: false};
const folderModel = {name: 'Home', path: '/', isFolder: true};

function setUp() {
    jest.mocked(getAppsState).mockReturnValue({
        fileExtensions: [{extension: 'txt', routeName: '', newFileMenu: {menuTitle: () => 'Plain text file'}}],
    } as never);
    jest.mocked(queryResourcesByParentPath).mockReturnValue({
        fetch: async () => [siblingModel],
    } as never);
    jest.mocked(queryResourcesByPath).mockReturnValue({
        fetch: async () => [folderModel],
    } as never);
    jest.mocked(NetworkManager.getClient).mockReturnValue({putFile, mkcol: jest.fn()} as never);
}

const ctx = (promptResult: string | null, folderPermissions?: string): ActionContext => ({
    serverUrl: 'https://example.test',
    driveId: 'drive1',
    path: '/',
    resources: [],
    folderPermissions,
    navigate: jest.fn(),
    prompt: jest.fn(async () => promptResult),
    confirm: jest.fn(async () => true),
});

describe('newFileActions name clash', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        setUp();
    });

    it('refuses a name a sibling already owns and writes nothing', async () => {
        const actions = newFileActions();
        expect(actions).toHaveLength(1);

        await actions[0].run(ctx('taken.txt'));

        expect(showErrorMessage).toHaveBeenCalledWith({title: 'The name »taken.txt« is already taken'});
        expect(putFile).not.toHaveBeenCalled();
    });

    it('creates the file when the name is free', async () => {
        const actions = newFileActions();

        await actions[0].run(ctx('fresh.txt'));

        expect(showErrorMessage).not.toHaveBeenCalled();
        expect(putFile).toHaveBeenCalledWith('drive1', '/fresh.txt', '', 'text/plain');
    });

    it('does nothing when the prompt is cancelled', async () => {
        const actions = newFileActions();

        await actions[0].run(ctx(null));

        expect(showErrorMessage).not.toHaveBeenCalled();
        expect(putFile).not.toHaveBeenCalled();
    });
});

// useFileActionsCreateNewFolder's isVisible (currentFolder.canCreate()):
// a folder whose DAV letters lack FolderCreateable offers no creation.
describe('create actions folder gate', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        setUp();
    });

    it('offers folder and file creation when the folder permissions are unresolved or createable', () => {
        const menu = uploadMenuActions(undefined);
        const folder = menu.find((a) => a.id === 'create-new-folder')!;
        const file = menu.find((a) => a.id.startsWith('create-new-file-'))!;

        expect(folder.isEnabled(ctx(null))).toBe(true);
        expect(folder.isEnabled(ctx(null, 'RCKNVW'))).toBe(true);
        expect(file.isEnabled(ctx(null))).toBe(true);
        expect(file.isEnabled(ctx(null, 'RCKNVW'))).toBe(true);
    });

    it('offers no creation in a read-only folder', () => {
        const menu = uploadMenuActions(undefined);
        const folder = menu.find((a) => a.id === 'create-new-folder')!;
        const file = menu.find((a) => a.id.startsWith('create-new-file-'))!;

        expect(folder.isEnabled(ctx(null, 'R'))).toBe(false);
        expect(file.isEnabled(ctx(null, 'R'))).toBe(false);
    });
});
