jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientDrivesMix} from '@plaatfm/core/client/rest/drives';

describe('ClientDrives', () => {
    let client: ClientDrivesMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('getDrives', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/me/drives');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 'd1'}]});

        const drives = await client.getDrives();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(drives).toEqual([{id: 'd1'}]);
    });

    test('getDrive', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/drives/d1');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'd1'});

        const drive = await client.getDrive('d1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(drive).toEqual({id: 'd1'});
    });

    test('getAllDrives', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/drives');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 'd1'}]});

        const drives = await client.getAllDrives();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(drives).toEqual([{id: 'd1'}]);
    });

    test('createDrive', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/drives');
        const expectedOptions = {method: 'post', body: {name: 'Project'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'd1', name: 'Project'});

        const drive = await client.createDrive({name: 'Project'});

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(drive).toEqual({id: 'd1', name: 'Project'});
    });

    test('updateDrive', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/drives/d1');
        const expectedOptions = {method: 'patch', body: {name: 'Renamed'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'd1', name: 'Renamed'});

        const drive = await client.updateDrive('d1', {name: 'Renamed'});

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(drive).toEqual({id: 'd1', name: 'Renamed'});
    });

    test('disableDrive', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/drives/d1');
        const expectedOptions = {method: 'delete'};

        await client.disableDrive('d1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('deleteDrive', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/drives/d1');
        const expectedOptions = {method: 'delete', headers: {Purge: 'T'}};

        await client.deleteDrive('d1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('restoreDrive', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/drives/d1');
        const expectedOptions = {method: 'patch', body: {name: 'Restored'}, headers: {Restore: 'true'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'd1', name: 'Restored'});

        const drive = await client.restoreDrive('d1', 'Restored');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(drive).toEqual({id: 'd1', name: 'Restored'});
    });
});
