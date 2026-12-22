import DatabaseManager from '@plaatfm/core/database/manager';
import {castResource} from '@plaatfm/core/lib/cast/cast';
import {getActiveOwner, replaceSelection} from '@plaatfm/core/store/selection_store';
import {openSideBar, openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {lockVault as lockVaultStore, unlockVault as unlockVaultStore} from '@plaatfm/core/store/vault_store';
import {logError} from '@plaatfm/core/utils/log';
import {navigateToPath} from '@plaatfm/core/utils/navigation';

import {
    cast,
    copyLink,
    lockVault,
    navigate,
    showDetails,
    showMembers,
    showShares,
    unlockVault,
} from '@plaatfm/core/commands/local/ui';
import type {Resource} from '@plaatfm/core/client/rest/webdav';


jest.mock('@plaatfm/core/lib/cast/cast', () => ({castResource: jest.fn()}));
jest.mock('@plaatfm/core/store/selection_store');
jest.mock('@plaatfm/core/store/side_bar_store');
jest.mock('@plaatfm/core/store/vault_store');
jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/navigation');

const serverUrl = 'baseHandler.test.com';
const resource = {id: 'r1', name: 'a.txt', path: '/a.txt', type: 'file'} as Resource;

beforeEach(async () => {
    jest.resetAllMocks();
    await DatabaseManager.init([serverUrl]);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('showDetails', () => {
    it('should handle not found database', async () => {
        const result = await showDetails('foo', [resource]);

        expect(result).toEqual({error: expect.anything()});
    });

    it('should select the resources and open the sidebar successfully', async () => {
        (getActiveOwner as jest.Mock).mockReturnValue('files');

        const result = await showDetails(serverUrl, [resource]);

        expect(replaceSelection).toHaveBeenCalledWith('files', [resource]);
        expect(openSideBar).toHaveBeenCalled();
        expect(result).toEqual({resources: [resource]});
    });

    it('should handle error during showDetails', async () => {
        const error = new Error('Test error');
        (openSideBar as jest.Mock).mockImplementation(() => {
            throw error;
        });

        const result = await showDetails(serverUrl, [resource]);

        expect(logError).toHaveBeenCalledWith('showDetails', error);
        expect(result).toEqual({error});
    });
});

describe('showShares', () => {
    it('should handle not found database', async () => {
        const result = await showShares('foo', [resource]);

        expect(result).toEqual({error: expect.anything()});
    });

    it('should select the resources and open the sharing panel successfully', async () => {
        (getActiveOwner as jest.Mock).mockReturnValue('files');

        const result = await showShares(serverUrl, [resource]);

        expect(replaceSelection).toHaveBeenCalledWith('files', [resource]);
        expect(openSideBarPanel).toHaveBeenCalledWith('sharing');
        expect(result).toEqual({resources: [resource]});
    });

    it('should handle error during showShares', async () => {
        const error = new Error('Test error');
        (openSideBarPanel as jest.Mock).mockImplementation(() => {
            throw error;
        });

        const result = await showShares(serverUrl, [resource]);

        expect(logError).toHaveBeenCalledWith('showShares', error);
        expect(result).toEqual({error});
    });
});

describe('showMembers', () => {
    it('should handle not found database', async () => {
        const result = await showMembers('foo');

        expect(result).toEqual({error: expect.anything()});
    });

    it('should open the sharing panel successfully', async () => {
        const result = await showMembers(serverUrl);

        expect(openSideBarPanel).toHaveBeenCalledWith('sharing');
        expect(result).toEqual({});
    });

    it('should handle error during showMembers', async () => {
        const error = new Error('Test error');
        (openSideBarPanel as jest.Mock).mockImplementation(() => {
            throw error;
        });

        const result = await showMembers(serverUrl);

        expect(logError).toHaveBeenCalledWith('showMembers', error);
        expect(result).toEqual({error});
    });
});

describe('copyLink', () => {
    it('should handle not found database', async () => {
        const result = await copyLink('foo', 'https://example.com/s/abc');

        expect(result).toEqual({error: expect.anything()});
    });

    it('should write the url to the clipboard successfully', async () => {
        const writeText = jest.fn().mockResolvedValue(undefined);
        Object.assign(global, {navigator: {clipboard: {writeText}}});

        const result = await copyLink(serverUrl, 'https://example.com/s/abc');

        expect(writeText).toHaveBeenCalledWith('https://example.com/s/abc');
        expect(result).toEqual({url: 'https://example.com/s/abc'});
    });

    it('should handle error during copyLink', async () => {
        const error = new Error('Test error');
        Object.assign(global, {navigator: {clipboard: {writeText: jest.fn().mockRejectedValue(error)}}});

        const result = await copyLink(serverUrl, 'https://example.com/s/abc');

        expect(logError).toHaveBeenCalledWith('copyLink', error);
        expect(result).toEqual({error});
    });
});

describe('cast', () => {
    it('should handle not found database', async () => {
        const result = await cast('foo', resource);

        expect(result).toEqual({error: expect.anything()});
    });

    it('should cast the resource successfully', async () => {
        (castResource as jest.Mock).mockResolvedValue(undefined);

        const result = await cast(serverUrl, resource);

        expect(castResource).toHaveBeenCalledWith(resource);
        expect(result).toEqual({resource});
    });

    it('should handle error during cast', async () => {
        const error = new Error('Test error');
        (castResource as jest.Mock).mockRejectedValue(error);

        const result = await cast(serverUrl, resource);

        expect(logError).toHaveBeenCalledWith('cast', error);
        expect(result).toEqual({error});
    });
});

describe('navigate', () => {
    it('should handle not found database', async () => {
        const result = await navigate('foo', '/files/rename');

        expect(result).toEqual({error: expect.anything()});
    });

    it('should navigate with the params and reset flag successfully', async () => {
        const result = await navigate(serverUrl, '/files/rename', {path: '/a'}, true);

        expect(navigateToPath).toHaveBeenCalledWith('/files/rename', {path: '/a'}, true);
        expect(result).toEqual({pathname: '/files/rename'});
    });

    it('should handle error during navigate', async () => {
        const error = new Error('Test error');
        (navigateToPath as jest.Mock).mockImplementation(() => {
            throw error;
        });

        const result = await navigate(serverUrl, '/files/rename');

        expect(logError).toHaveBeenCalledWith('navigate', error);
        expect(result).toEqual({error});
    });
});

describe('lockVault', () => {
    it('should handle not found database', async () => {
        const result = await lockVault('foo');

        expect(result).toEqual({error: expect.anything()});
    });

    it('should lock the vault successfully', async () => {
        const result = await lockVault(serverUrl);

        expect(lockVaultStore).toHaveBeenCalled();
        expect(result).toEqual({});
    });

    it('should handle error during lockVault', async () => {
        const error = new Error('Test error');
        (lockVaultStore as jest.Mock).mockImplementation(() => {
            throw error;
        });

        const result = await lockVault(serverUrl);

        expect(logError).toHaveBeenCalledWith('lockVault', error);
        expect(result).toEqual({error});
    });
});

describe('unlockVault', () => {
    it('should handle not found database', async () => {
        const result = await unlockVault('foo', '/vault', 'secret');

        expect(result).toEqual({error: expect.anything()});
    });

    it('should unlock the vault with the passphrase successfully', async () => {
        const result = await unlockVault(serverUrl, '/vault', 'secret');

        expect(unlockVaultStore).toHaveBeenCalledWith('/vault', 'secret');
        expect(result).toEqual({root: '/vault'});
    });

    it('should handle error during unlockVault', async () => {
        const error = new Error('Test error');
        (unlockVaultStore as jest.Mock).mockImplementation(() => {
            throw error;
        });

        const result = await unlockVault(serverUrl, '/vault', 'secret');

        expect(logError).toHaveBeenCalledWith('unlockVault', error);
        expect(result).toEqual({error});
    });
});
