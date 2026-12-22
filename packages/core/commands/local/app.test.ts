import {storeApps} from '@plaatfm/core/commands/local/app';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getServerApps, type ServerApps} from '@plaatfm/core/queries/servers/apps';
import {registerUploadMenu} from '@plaatfm/extension-system/uploadMenu';

jest.mock('@/extensions/claims', () => ({
    internalClaims: () => [],
    manifestClaims: () => [],
    officeClaims: () => [],
}));
jest.mock('@plaatfm/core/utils/log', () => ({logError: jest.fn()}));
jest.mock('@plaatfm/extension-system/uploadMenu', () => ({registerUploadMenu: jest.fn()}));
jest.mock('@/components/external-app/externalContributions', () => ({registerContributions: jest.fn()}));

const serverUrl = 'apps.local.test.com';

const apps: ServerApps = {
    regularApps: [{id: 'tasks', url: '/apps/tasks/'}],
    manifests: {tasks: {appInfo: {id: 'tasks', name: 'Tasks'}}},
    mimeTypes: [],
};

beforeEach(async () => {
    await DatabaseManager.init([serverUrl]);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('storeApps', () => {
    it('should handle not found database', async () => {
        const result = await storeApps('foo', apps);

        expect(result).toEqual({error: expect.anything()});
    });

    it('should store the apps successfully and register their manifests', async () => {
        const result = await storeApps(serverUrl, apps);

        expect(result.error).toBeUndefined();
        const {database} = DatabaseManager.serverDatabases[serverUrl]!;
        expect(await getServerApps(database)).toEqual(apps);
        expect(registerUploadMenu).toHaveBeenCalled();
    });

    it('should handle database errors', async () => {
        const {operator} = DatabaseManager.serverDatabases[serverUrl]!;
        jest.spyOn(operator, 'handleSystem').mockRejectedValueOnce(new Error('boom'));

        const result = await storeApps(serverUrl, apps);

        expect(result.error).toBeTruthy();
    });
});
