jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientGuestLinksMix} from '@plaatfm/core/client/rest/guest_links';

const sessionResponse = (body: unknown, date = 'Tue, 08 Dec 2026 05:00:00 GMT') => ({
    ok: true,
    code: 200,
    headers: {date},
    data: body,
});

describe('ClientGuestLinks', () => {
    let client: ClientGuestLinksMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('verifyGuestLinkToken', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/extensions/org.libregraph/guestLinks/verify/token');
        const expectedOptions = {method: 'post', body: {token: 'tok'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce(
            sessionResponse({permissionId: 'p1', expirationDateTime: '2026-12-09T00:00:00Z'}),
        );

        const session = await client.verifyGuestLinkToken('tok');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions, false);
        expect(session).toEqual({
            permissionId: 'p1',
            expirationDateTime: '2026-12-09T00:00:00Z',
            serverDateTime: 'Tue, 08 Dec 2026 05:00:00 GMT',
        });
    });

    test('verifyGuestLinkPin', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/extensions/org.libregraph/guestLinks/verify/pin');
        const expectedOptions = {method: 'post', body: {pin: '123456', permissionId: 'p1'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce(
            sessionResponse({permissionId: 'p1', expirationDateTime: '2026-12-09T00:00:00Z'}),
        );

        await client.verifyGuestLinkPin('123456', 'p1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions, false);
    });

    test('renewGuestLink', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/extensions/org.libregraph/guestLinks/renew');
        const expectedOptions = {method: 'post', body: {permissionId: 'p1'}};

        await client.renewGuestLink('p1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('logoutGuestLink', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/extensions/org.libregraph/guestLinks/logout');
        const expectedOptions = {method: 'post'};

        await client.logoutGuestLink();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });
});
