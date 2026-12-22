jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientAuthAppMix} from '@plaatfm/core/client/rest/auth_app';

describe('ClientAuthApp', () => {
    let client: ClientAuthAppMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('getAppTokens', async () => {
        const expectedUrl = `${client.getBaseUrl()}/auth-app/tokens`;
        const expectedOptions = {method: 'get'};
        const tokens = [
            {
                token: 't1',
                label: 'Phone',
                created_date: '2026-01-01T00:00:00Z',
                expiration_date: '2026-02-01T00:00:00Z',
            },
        ];
        jest.mocked(client.doFetch).mockResolvedValueOnce(tokens as any);

        const result = await client.getAppTokens();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(result).toEqual(tokens);
    });

    test('createAppToken', async () => {
        const expectedUrl = `${client.getBaseUrl()}/auth-app/tokens?label=Phone&expiry=72h`;
        const expectedOptions = {method: 'post'};
        const created = {
            token: 'secret',
            label: 'Phone',
            created_date: '2026-01-01T00:00:00Z',
            expiration_date: '2026-02-01T00:00:00Z',
        };
        jest.mocked(client.doFetch).mockResolvedValueOnce(created);

        const result = await client.createAppToken('Phone', '72h');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(result).toEqual(created);
    });

    test('deleteAppToken', async () => {
        const expectedUrl = `${client.getBaseUrl()}/auth-app/tokens?token=secret`;
        const expectedOptions = {method: 'delete'};

        await client.deleteAppToken('secret');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });
});
