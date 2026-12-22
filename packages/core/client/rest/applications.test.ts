jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientApplicationsMix} from '@plaatfm/core/client/rest/applications';

describe('ClientApplications', () => {
    let client: ClientApplicationsMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('getApplications', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/applications');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 'app1', displayName: 'App'}]});

        const apps = await client.getApplications();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(apps).toEqual([{id: 'app1', displayName: 'App'}]);
    });

    test('getApplication', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/applications/app1');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'app1', displayName: 'App'});

        const app = await client.getApplication('app1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(app).toEqual({id: 'app1', displayName: 'App'});
    });
});
