// Web stand-in for the `react-native-keychain` calls used by
// `src/init/credentials.ts`. Browsers have no keychain an app can write to,
// so internet credentials are kept in localStorage, one entry per server --
// the same place a browser OIDC client keeps its tokens.
import type {BaseOptions, InternetCredentials, Result, SetOptions} from 'react-native-keychain';

type Stored = {username: string; password: string};

export enum SECURITY_LEVEL {
    SECURE_SOFTWARE = 'SECURE_SOFTWARE',
    SECURE_HARDWARE = 'SECURE_HARDWARE',
    ANY = 'ANY',
}

const PREFIX = 'plaat.keychain.internet:';
const GENERIC_PREFIX = 'plaat.keychain.generic:';

const read = (server: string): Stored | undefined => {
    try {
        const raw = globalThis.localStorage?.getItem(PREFIX + server);
        return raw ? (JSON.parse(raw) as Stored) : undefined;
    } catch {
        return undefined;
    }
};

const servers = (): string[] => {
    const storage = globalThis.localStorage;
    if (!storage) {
        return [];
    }
    const out: string[] = [];
    for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key?.startsWith(PREFIX)) {
            out.push(key.slice(PREFIX.length));
        }
    }
    return out;
};

export async function setInternetCredentials(
    server: string,
    username: string,
    password: string,
    _options?: SetOptions,
): Promise<false | Result> {
    try {
        globalThis.localStorage.setItem(PREFIX + server, JSON.stringify({username, password} satisfies Stored));
        return {service: server, storage: 'localStorage'} as unknown as Result;
    } catch {
        return false;
    }
}

export async function getInternetCredentials(server: string): Promise<false | InternetCredentials> {
    const stored = read(server);
    if (!stored) {
        return false;
    }
    return {
        server,
        service: server,
        username: stored.username,
        password: stored.password,
        storage: 'localStorage',
    } as unknown as InternetCredentials;
}

export async function resetInternetCredentials({server}: BaseOptions & {server?: string}): Promise<boolean> {
    if (server) {
        globalThis.localStorage?.removeItem(PREFIX + server);
    }
    return true;
}

export async function setGenericPassword(
    username: string,
    password: string,
    options?: SetOptions,
): Promise<false | Result> {
    const service = options?.service ?? '';
    try {
        globalThis.localStorage.setItem(GENERIC_PREFIX + service, JSON.stringify({username, password} satisfies Stored));
        return {service, storage: 'localStorage'} as unknown as Result;
    } catch {
        return false;
    }
}

export async function getGenericPassword(options?: BaseOptions): Promise<false | {username: string; password: string}> {
    try {
        const raw = globalThis.localStorage?.getItem(GENERIC_PREFIX + (options?.service ?? ''));
        return raw ? (JSON.parse(raw) as Stored) : false;
    } catch {
        return false;
    }
}

export async function resetGenericPassword(options?: BaseOptions): Promise<boolean> {
    globalThis.localStorage?.removeItem(GENERIC_PREFIX + (options?.service ?? ''));
    return true;
}

// On native Android this lists the services that hold credentials; here the
// stored servers play that role, which is what `credentials.ts` uses it for.
export async function getAllGenericPasswordServices(): Promise<string[]> {
    return servers();
}

export async function getAllInternetCredentialServers(): Promise<string[]> {
    return servers();
}
