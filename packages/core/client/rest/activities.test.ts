jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientActivitiesMix} from '@plaatfm/core/client/rest/activities';

describe('ClientActivities', () => {
    let client: ClientActivitiesMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('getActivities', async () => {
        const expectedUrl = `${client.getGraphUrl('/v1beta1/extensions/org.libregraph/activities')}?kql=driveitemid%3Aitem1&%24top=10`;
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 'a1'}]});

        const activities = await client.getActivities('driveitemid:item1', 10);

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(activities).toEqual([{id: 'a1'}]);
    });
});
