import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {
    fetchMimeTypes,
    fetchRegularAppConfig,
    fetchRegularApps,
    openExternalPreview,
    openRegularApp,
} from '@plaatfm/core/commands/remote/external-app';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'https://basehandler.test.com';

const mockClient = {
    get: jest.fn(),
    post: jest.fn(),
    getPublicJson: jest.fn(),
    getBaseUrl: jest.fn(() => serverUrl),
};

beforeAll(() => {
    // @ts-ignore
    NetworkManager.getClient = () => mockClient;
});

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('fetchRegularApps', () => {
    it('lists the apps the server offers', async () => {
        mockClient.get.mockResolvedValue({apps: [{id: 'tasks', url: '/apps/tasks/'}]});

        const result = await fetchRegularApps(serverUrl);

        expect(mockClient.get).toHaveBeenCalledWith(`${serverUrl}/api/apps`);
        expect(result).toEqual({apps: [{id: 'tasks', url: '/apps/tasks/'}]});
    });

    it('handles the error on a failed list', async () => {
        const error = new Error('boom');
        mockClient.get.mockRejectedValue(error);

        const result = await fetchRegularApps(serverUrl);

        expect(logDebug).toHaveBeenCalledWith('error on fetchRegularApps', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});

describe('fetchRegularAppConfig', () => {
    const app = {id: 'tasks', url: '/apps/tasks/', config: '/apps/tasks/config.json'};

    it('fetches the app\'s manifest without credentials', async () => {
        const config = {appInfo: {name: 'Tasks'}, extensions: []};
        mockClient.getPublicJson.mockResolvedValue(config);

        const result = await fetchRegularAppConfig(serverUrl, app);

        expect(mockClient.getPublicJson).toHaveBeenCalledWith(`${serverUrl}/apps/tasks/config.json`);
        expect(result).toEqual({config});
    });

    it('handles the error on a refused manifest', async () => {
        const error = new Error('404');
        mockClient.getPublicJson.mockRejectedValue(error);

        const result = await fetchRegularAppConfig(serverUrl, app);

        expect(logDebug).toHaveBeenCalledWith('error on fetchRegularAppConfig', getFullErrorMessage(error), 'tasks');
        expect(result).toEqual({error});
    });
});

describe('fetchMimeTypes', () => {
    it('lists what the app provider can open', async () => {
        const mimeTypes = [{mime_type: 'text/plain', app_providers: []}];
        mockClient.get.mockResolvedValue({'mime-types': mimeTypes});

        const result = await fetchMimeTypes(serverUrl);

        expect(mockClient.get).toHaveBeenCalledWith(`${serverUrl}/app/list`);
        expect(result).toEqual({mimeTypes});
    });

    it('handles the error on a server without the app provider', async () => {
        const error = new Error('404');
        mockClient.get.mockRejectedValue(error);

        const result = await fetchMimeTypes(serverUrl);

        expect(logDebug).toHaveBeenCalledWith('error on fetchMimeTypes', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});

const launched = {
    app_url: 'https://office.test/edit',
    form_parameters: {access_token: 'tok', access_token_ttl: '123'},
};
const session = {
    url: 'https://office.test/edit',
    formParameters: {access_token: 'tok', access_token_ttl: '123'},
    accessToken: 'tok',
    expiresAt: 123,
};

describe('openRegularApp', () => {
    it('launches the app on its own with the token form', async () => {
        mockClient.post.mockResolvedValue(launched);

        const result = await openRegularApp(serverUrl, {id: 'tasks', url: '/apps/tasks/'});

        expect(mockClient.post).toHaveBeenCalledWith(`${serverUrl}/app/launch?app_name=tasks`);
        expect(result).toEqual({session});
    });

    it('handles the error on a failed launch', async () => {
        const error = new Error('boom');
        mockClient.post.mockRejectedValue(error);

        const result = await openRegularApp(serverUrl, {id: 'tasks', url: '/apps/tasks/'});

        expect(logDebug).toHaveBeenCalledWith('error on openRegularApp', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});

describe('openExternalPreview', () => {
    it('launches the file in its app with the token form', async () => {
        mockClient.post.mockResolvedValue(launched);

        const result = await openExternalPreview(serverUrl, 'Collabora', 'file-1');

        expect(mockClient.post).toHaveBeenCalledWith(`${serverUrl}/app/launch?app_name=Collabora&file_id=file-1`);
        expect(result).toEqual({session});
    });

    it('handles the error on a failed launch', async () => {
        const error = new Error('boom');
        mockClient.post.mockRejectedValue(error);

        const result = await openExternalPreview(serverUrl, 'Collabora', 'file-1');

        expect(logDebug).toHaveBeenCalledWith('error on openExternalPreview', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});
