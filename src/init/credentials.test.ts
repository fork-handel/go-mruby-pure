describe('credentials cache', () => {
    const SERVER = 'https://a.example.com';
    let store: Map<string, {username: string; password: string}>;
    let oidcStore: Map<string, {username: string; password: string}>;
    let deferredRead: Promise<{username: string; password: string} | false> | undefined;

    const loadCredentials = () => {
        jest.doMock('@plaatfm/core/utils/keychain', () => ({
            __esModule: true,
            getAllGenericPasswordServices: jest.fn(async () => [...store.keys()]),
            getAllInternetCredentialServers: jest.fn(async () => [...store.keys()]),
            getInternetCredentials: jest.fn(() => deferredRead ?? store.get(SERVER) ?? false),
            getGenericPassword: jest.fn(async ({service}: {service: string}) => oidcStore.get(service) ?? false),
            setGenericPassword: jest.fn(async (username: string, password: string, {service}: {service: string}) => {
                oidcStore.set(service, {username, password});
                return {service};
            }),
            resetGenericPassword: jest.fn(async ({service}: {service: string}) => oidcStore.delete(service)),
            resetInternetCredentials: jest.fn(async ({server}: {server?: string}) => {
                if (server) {
                    store.delete(server);
                }
                return true;
            }),
            setInternetCredentials: jest.fn(async (server: string, username: string, password: string) => {
                store.set(server, {username, password});
                return {service: server};
            }),
            SECURITY_LEVEL: {SECURE_SOFTWARE: 'SECURE_SOFTWARE'},
        }));

        jest.doMock('@plaatfm/core/database/manager', () => ({
            __esModule: true,
            default: {
                getActiveServerUrl: jest.fn(async () => SERVER),
            },
        }));

        jest.doMock('@plaatfm/core/utils/log', () => ({
            logDebug: jest.fn(),
            logWarning: jest.fn(),
        }));

        jest.doMock('@plaatfm/core/managers/shell_bridge', () => ({
            __esModule: true,
            publishSession: jest.fn(async () => undefined),
        }));

        return require('@plaatfm/core/utils/credentials') as typeof import('@plaatfm/core/utils/credentials');
    };

    beforeEach(() => {
        jest.resetModules();
        jest.clearAllMocks();
        store = new Map([[SERVER, {username: 'token,user-1', password: 'token-abc'}]]);
        oidcStore = new Map();
        deferredRead = undefined;
    });

    it('does not resurrect a credential removed during an in-flight keychain read', async () => {
        let resolveRead: ((value: {username: string; password: string} | false) => void) | undefined;
        deferredRead = new Promise((resolve) => {
            resolveRead = resolve;
        });

        const creds = loadCredentials();
        const inFlight = creds.getAllServerCredentials();

        // While the keychain read is pending, the server is removed.
        await creds.removeServerCredentials(SERVER);

        resolveRead!({username: 'token,user-1', password: 'token-abc'});
        const result = await inFlight;

        expect(result).toEqual([]);
        expect(await creds.getAllServerCredentials()).toEqual([]);
    });

    it('does not resurrect a removed server when a refresh persists a new token', async () => {
        // The OIDC refresh in `@plaatfm/core/auth/token_refresh` persists via a plain
        // `setServerCredentials` call when its network request completes; if
        // sign-out removed the credential in the meantime, that write must not
        // bring the saved server back (spec 10.5).
        const creds = loadCredentials();
        await creds.removeServerCredentials(SERVER);

        await creds.setServerCredentials(SERVER, 'refreshed-token');

        expect(store.has(SERVER)).toBe(false);
        expect(await creds.getAllServerCredentials()).toEqual([]);
    });

    it('does not resurrect a server removed while a token write is in flight', async () => {
        let resolveRead: ((value: {username: string; password: string} | false) => void) | undefined;
        deferredRead = new Promise((resolve) => {
            resolveRead = resolve;
        });

        const creds = loadCredentials();
        // A token write (e.g. the API client's credential tracking) has read
        // the old entry and is about to persist a replacement.
        const write = creds.setServerCredentials(SERVER, 'replacement-token');

        await creds.removeServerCredentials(SERVER);
        resolveRead!({username: 'token,user-1', password: 'token-abc'});
        await write;

        expect(store.has(SERVER)).toBe(false);
        expect(await creds.getAllServerCredentials()).toEqual([]);
    });

    it('allows an explicit sign-in to store credentials again after removal', async () => {
        const creds = loadCredentials();
        await creds.removeServerCredentials(SERVER);

        await creds.setServerCredentials(SERVER, 'fresh-token', undefined, {allowAfterRemoval: true});

        expect(store.get(SERVER)?.password).toContain('fresh-token');
        expect(await creds.getAllServerCredentials()).toEqual([
            expect.objectContaining({serverUrl: SERVER, token: 'fresh-token'}),
        ]);
    });
});
