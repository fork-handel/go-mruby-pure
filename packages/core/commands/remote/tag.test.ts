import {MM_TABLES} from '@plaatfm/core/constants/database';
import TestHelper from '@test/test_helper';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {queryAllTags} from '@plaatfm/core/queries/servers/tag';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {assignTags, fetchTags, unassignTags} from '@plaatfm/core/commands/remote/tag';

import type ResourceTagModel from '@plaatfm/core/database/models/server/resource_tag';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'baseHandler.test.com';
let database: Database;
let operator: ServerDataOperator;

const mockClient = {
    getTags: jest.fn(),
    assignTags: jest.fn(),
    unassignTags: jest.fn(),
};

beforeAll(() => {
    // @ts-ignore
    NetworkManager.getClient = () => mockClient;
});

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
    ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('fetchTags', () => {
    it('should fetch tags successfully', async () => {
        mockClient.getTags.mockResolvedValue(['a', 'b']);

        const result = await fetchTags(serverUrl);

        expect(mockClient.getTags).toHaveBeenCalledWith();
        expect(result).toEqual({tags: ['a', 'b']});
        expect((await queryAllTags(database).fetch()).map((tag) => tag.id)).toEqual(['a', 'b']);
    });

    it('should prune tags the server no longer reports', async () => {
        await operator.handleTags({tags: [TestHelper.fakeTag({id: 'gone', tag: 'gone'})], prepareRecordsOnly: false});
        await operator.handleResourceTags({
            resourceTags: [TestHelper.fakeResourceTag({resource_id: 'r1', tag: 'gone'})],
            prepareRecordsOnly: false,
        });
        mockClient.getTags.mockResolvedValue(['a']);

        const result = await fetchTags(serverUrl);

        expect(mockClient.getTags).toHaveBeenCalledWith();
        expect(result.error).toBeUndefined();
        expect((await queryAllTags(database).fetch()).map((tag) => tag.id)).toEqual(['a']);
        expect(await database.get(MM_TABLES.SERVER.RESOURCE_TAG).query().fetch()).toHaveLength(0);
    });

    it('should handle error during fetchTags', async () => {
        const error = new Error('Test error');
        mockClient.getTags.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchTags(serverUrl);

        expect(mockClient.getTags).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchTags', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('assignTags', () => {
    it('should assign tags successfully', async () => {
        mockClient.assignTags.mockResolvedValue(undefined);

        const result = await assignTags(serverUrl, 'res1', ['a']);

        expect(mockClient.assignTags).toHaveBeenCalledWith('res1', ['a']);
        expect(result).toEqual({tags: ['a']});
        expect((await queryAllTags(database).fetch()).map((tag) => tag.id)).toEqual(['a']);
        const resourceTags = await database.get<ResourceTagModel>(MM_TABLES.SERVER.RESOURCE_TAG).query().fetch();
        expect(resourceTags).toHaveLength(1);
        expect(resourceTags[0].resourceId).toBe('res1');
    });

    it('should handle error during assignTags', async () => {
        const error = new Error('Test error');
        mockClient.assignTags.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await assignTags(serverUrl, 'res1', ['a']);

        expect(mockClient.assignTags).toHaveBeenCalledWith('res1', ['a']);
        expect(logDebug).toHaveBeenCalledWith('error on assignTags', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('unassignTags', () => {
    it('should unassign tags successfully', async () => {
        await operator.handleTags({tags: [{id: 'a', tag: 'a'}], prepareRecordsOnly: false});
        await operator.handleResourceTags({
            resourceTags: [{id: 'res1-a', resource_id: 'res1', tag: 'a'}],
            prepareRecordsOnly: false,
        });
        mockClient.unassignTags.mockResolvedValue(undefined);

        const result = await unassignTags(serverUrl, 'res1', ['a']);

        expect(mockClient.unassignTags).toHaveBeenCalledWith('res1', ['a']);
        expect(result).toEqual({tags: ['a']});
        expect(await database.get(MM_TABLES.SERVER.RESOURCE_TAG).query().fetch()).toHaveLength(0);
    });

    it('should handle error during unassignTags', async () => {
        const error = new Error('Test error');
        mockClient.unassignTags.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await unassignTags(serverUrl, 'res1', ['a']);

        expect(mockClient.unassignTags).toHaveBeenCalledWith('res1', ['a']);
        expect(logDebug).toHaveBeenCalledWith('error on unassignTags', 'Full error message');
        expect(result).toEqual({error});
    });
});
