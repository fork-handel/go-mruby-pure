import DatabaseManager from '@plaatfm/core/database/manager';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';
import {getCurrentUserId} from '@plaatfm/core/queries/servers/system';
import {getUserById} from '@plaatfm/core/queries/servers/user';

import {publishSession} from '@plaatfm/core/managers/shell_bridge';

jest.mock('@plaatfm/core/database/manager', () => ({
    __esModule: true,
    default: {serverDatabases: {} as Record<string, {database: unknown}>},
}));

jest.mock('@plaatfm/core/utils/credentials', () => ({
    getServerCredentials: jest.fn(),
}));

jest.mock('@plaatfm/core/queries/servers/system', () => ({
    getCurrentUserId: jest.fn(),
}));

jest.mock('@plaatfm/core/queries/servers/user', () => ({
    getUserById: jest.fn(),
}));

describe('publishSession', () => {
    const serverUrl = 'https://cloud.example.com';
    const publish = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        (globalThis as {__plaatSession?: typeof publish}).__plaatSession = publish;
        (DatabaseManager as unknown as {serverDatabases: Record<string, {database: unknown}>}).serverDatabases = {
            [serverUrl]: {database: {}} as {database: unknown},
        };
    });

    afterEach(() => {
        delete (globalThis as {__plaatSession?: typeof publish}).__plaatSession;
    });

    it('publishes the active session for the GTK shell', async () => {
        (getServerCredentials as jest.Mock).mockResolvedValue({
            token: 'access-token',
            refreshToken: 'refresh-token',
            expiresAt: 1234,
        });
        (getCurrentUserId as jest.Mock).mockResolvedValue('user-1');
        (getUserById as jest.Mock).mockResolvedValue({id: 'user-1', onPremisesSamAccountName: 'alice'});

        await publishSession(serverUrl);

        expect(publish).toHaveBeenCalledWith({
            server: serverUrl,
            token: 'access-token',
            expiresAt: 1234,
            user: 'alice',
            refresh: 'refresh-token',
        });
    });

    it('publishes an empty session when credentials are gone (logout/forget)', async () => {
        (getServerCredentials as jest.Mock).mockResolvedValue(null);

        await publishSession(serverUrl);

        expect(publish).toHaveBeenCalledWith({
            server: '',
            token: '',
            expiresAt: 0,
            user: '',
            refresh: '',
        });
    });

    it('does not publish before the current user row exists', async () => {
        (getServerCredentials as jest.Mock).mockResolvedValue({token: 'access-token'});
        (getCurrentUserId as jest.Mock).mockResolvedValue(undefined);

        await publishSession(serverUrl);

        expect(publish).not.toHaveBeenCalled();
    });
});
