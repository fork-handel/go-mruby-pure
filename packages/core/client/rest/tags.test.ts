jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientTagsMix} from '@plaatfm/core/client/rest/tags';

describe('ClientTags', () => {
    let client: ClientTagsMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('getTags', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/extensions/org.libregraph/tags');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: ['work']});

        const tags = await client.getTags();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(tags).toEqual(['work']);
    });

    test('assignTags', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/extensions/org.libregraph/tags');
        const expectedOptions = {method: 'put', body: {resourceId: 'r1', tags: ['work']}};

        await client.assignTags('r1', ['work']);

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('unassignTags', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/extensions/org.libregraph/tags');
        const expectedOptions = {method: 'delete', body: {resourceId: 'r1', tags: ['work']}};

        await client.unassignTags('r1', ['work']);

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });
});
