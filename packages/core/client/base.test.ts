import ClientBase from '@plaatfm/core/client/base';
import TestHelper from '@test/test_helper';

describe('ClientBase', () => {
    let client: ClientBase;

    beforeAll(() => {
        client = new ClientBase(TestHelper.createMockApiClient('https://cloud.example'));
    });

    test('getBaseUrl returns apiClient baseUrl', () => {
        expect(client.getBaseUrl()).toBe('https://cloud.example');
    });

    test('url helpers build correct endpoints', () => {
        expect(client.getGraphUrl('/v1.0/me')).toBe('https://cloud.example/graph/v1.0/me');
        expect(client.getDavUrl('/spaces/abc')).toBe('https://cloud.example/dav/spaces/abc');
        expect(client.getOcsUrl('/v1.php/cloud/capabilities?format=json')).toBe(
            'https://cloud.example/ocs/v1.php/cloud/capabilities?format=json',
        );
        expect(client.getSettingsUrl('roles-list')).toBe('https://cloud.example/api/v0/settings/roles-list');
    });

    test('encodePath preserves slashes and encodes segments', () => {
        expect(client.encodePath('/spaces/a b/c')).toBe('/spaces/a%20b/c');
    });

    test('joinPath normalizes slashes', () => {
        expect(client.joinPath('spaces', 'drive', '/folder/')).toBe('/spaces/drive/folder');
    });

    test('doFetch delegates to doFetchWithTracking', async () => {
        const spy = jest.spyOn(client, 'doFetchWithTracking').mockResolvedValue({ok: true} as any);
        await client.doFetch('https://cloud.example/test', {method: 'get'});
        expect(spy).toHaveBeenCalledWith('https://cloud.example/test', {method: 'get'}, true);
        spy.mockRestore();
    });
});
