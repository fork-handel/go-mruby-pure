import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {creatableClaims} from '@plaatfm/core/utils/file_claims';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';
import {tryOpenURL} from '@plaatfm/core/utils/url';

import {
    createFileFromClaim,
    fetchFileBytes,
    fetchFileContent,
    fetchPathForFileId,
    openShortcut,
    saveFileContent,
} from '@plaatfm/core/commands/remote/file';

jest.mock('@/extensions/claims', () => ({
    internalClaims: () => [],
    manifestClaims: () => [],
    officeClaims: () => [],
}));
jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');
jest.mock('@plaatfm/core/utils/url');
jest.mock('@plaatfm/core/commands/remote/resource');
jest.mock('@plaatfm/core/utils/file_claims', () => ({
    ...jest.requireActual('@plaatfm/core/utils/file_claims'),
    creatableClaims: jest.fn(),
}));

const serverUrl = 'baseHandler.test.com';

const mockClient = {
    getFile: jest.fn(),
    putFile: jest.fn(),
    getBytes: jest.fn(),
    getPathForFileId: jest.fn(),
    mkcol: jest.fn(),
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

describe('fetchFileContent', () => {
    it('reads the file', async () => {
        mockClient.getFile.mockResolvedValue('hello');

        const result = await fetchFileContent(serverUrl, 'd1', '/a.txt');

        expect(mockClient.getFile).toHaveBeenCalledWith('d1', '/a.txt');
        expect(result).toEqual({content: 'hello'});
    });

    it('handles the error on a failed read', async () => {
        const error = new Error('boom');
        mockClient.getFile.mockRejectedValue(error);

        const result = await fetchFileContent(serverUrl, 'd1', '/a.txt');

        expect(logDebug).toHaveBeenCalledWith('error on fetchFileContent', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});

describe('openShortcut', () => {
    it('opens the address of the shortcut', async () => {
        mockClient.getFile.mockResolvedValue('[InternetShortcut]\r\nURL=example.com/a\r\n');

        const result = await openShortcut(serverUrl, 'd1', '/a.url');

        expect(result).toEqual({url: 'https://example.com/a'});
        expect(tryOpenURL).toHaveBeenCalledWith('https://example.com/a');
    });

    it('refuses an address that is not http(s)', async () => {
        mockClient.getFile.mockResolvedValue('URL=ftp://example.com/a');

        const result = await openShortcut(serverUrl, 'd1', '/a.url');

        expect(result.error).toBeDefined();
        expect(tryOpenURL).not.toHaveBeenCalled();
    });

    it('handles the error on a failed download', async () => {
        const error = new Error('boom');
        mockClient.getFile.mockRejectedValue(error);

        const result = await openShortcut(serverUrl, 'd1', '/a.url');

        expect(logDebug).toHaveBeenCalledWith('error on openShortcut', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});

describe('saveFileContent', () => {
    it('writes the file', async () => {
        mockClient.putFile.mockResolvedValue(undefined);

        const result = await saveFileContent(serverUrl, 'd1', '/a.txt', 'hi', 'text/plain', {etag: 'e1'});

        expect(mockClient.putFile).toHaveBeenCalledWith('d1', '/a.txt', 'hi', 'text/plain', {etag: 'e1'});
        expect(result).toEqual({path: '/a.txt'});
    });

    it('handles the error on a failed write', async () => {
        const error = new Error('boom');
        mockClient.putFile.mockRejectedValue(error);

        const result = await saveFileContent(serverUrl, 'd1', '/a.txt', 'hi', 'text/plain');

        expect(logDebug).toHaveBeenCalledWith('error on saveFileContent', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});

describe('fetchFileBytes', () => {
    it('reads the bytes from an offset', async () => {
        const bytes = new Uint8Array([1, 2]);
        mockClient.getBytes.mockResolvedValue({bytes, status: 206});

        const result = await fetchFileBytes(serverUrl, 'd1', '/a.bin', 10);

        expect(mockClient.getBytes).toHaveBeenCalledWith('d1', '/a.bin', 10);
        expect(result).toEqual({bytes, status: 206});
    });

    it('handles the error on a failed read', async () => {
        const error = new Error('boom');
        mockClient.getBytes.mockRejectedValue(error);

        const result = await fetchFileBytes(serverUrl, 'd1', '/a.bin');

        expect(logDebug).toHaveBeenCalledWith('error on fetchFileBytes', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});

describe('fetchPathForFileId', () => {
    it('resolves the id to a path', async () => {
        mockClient.getPathForFileId.mockResolvedValue('/docs/a.txt');

        const result = await fetchPathForFileId(serverUrl, 'f1');

        expect(mockClient.getPathForFileId).toHaveBeenCalledWith('f1');
        expect(result).toEqual({path: '/docs/a.txt'});
    });

    it('handles the error on an unknown id', async () => {
        const error = new Error('404');
        mockClient.getPathForFileId.mockRejectedValue(error);

        const result = await fetchPathForFileId(serverUrl, 'f1');

        expect(logDebug).toHaveBeenCalledWith('error on fetchPathForFileId', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});

describe('createFileFromClaim', () => {
    beforeEach(() => {
        (creatableClaims as jest.Mock).mockReturnValue([{extension: 'txt', mimeType: 'text/plain', routeName: 'text-editor'}]);
    });

    it('creates an empty file of the claimed type', async () => {
        mockClient.putFile.mockResolvedValue(undefined);

        const result = await createFileFromClaim(serverUrl, 'd1', '/docs', 'a.txt', 'txt');

        expect(mockClient.putFile).toHaveBeenCalledWith('d1', '/docs/a.txt', '', 'text/plain');
        expect(result).toEqual({path: '/docs/a.txt', routeName: 'text-editor'});
    });

    it('handles the error on a failed create', async () => {
        const error = new Error('boom');
        mockClient.putFile.mockRejectedValue(error);

        const result = await createFileFromClaim(serverUrl, 'd1', '/docs', 'a.txt', 'txt');

        expect(logDebug).toHaveBeenCalledWith('error on createFileFromClaim', getFullErrorMessage(error));
        expect(result).toEqual({error});
    });
});
