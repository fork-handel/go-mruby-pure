import {loadAppStore} from '@/commands/remote/app_store';
import {
    getAppById,
    getAppStoreState,
    observeAppStore,
    parseRepositoryApps,
    setAppStoreLoaded,
} from '@/store/app_store_store';

import type {AppStoreRepository} from '@/components/logged_in/app-store/types';

const repository: AppStoreRepository = {name: 'test-repo', url: 'https://apps.example/index.json'};

// Trimmed from the real awesome-apps index: the fields the schema reads, plus
// unknown ones (`official`, `releaseDate`, `maxOpenCloud`) zod must strip.
const rawApp = (overrides: Record<string, unknown> = {}) => ({
    id: 'com.example.beta',
    name: 'Beta',
    subtitle: 'Second app',
    license: 'MIT',
    versions: [{version: '1.0.0', url: 'https://apps.example/beta-1.0.0.zip'}],
    authors: [],
    tags: [],
    official: true,
    ...overrides,
});

const feed = {
    apps: [
        rawApp(),
        rawApp({
            id: 'com.example.alpha',
            name: 'Alpha',
            subtitle: 'First app',
            badge: {label: 'New'},
            versions: [
                {
                    version: '2.0.0',
                    minOpenCloud: '9.0.0',
                    url: 'https://apps.example/alpha-2.0.0.zip',
                    releaseDate: '2026-01-02',
                },
                {version: '1.0.0', maxOpenCloud: '8.0.0', url: 'https://apps.example/alpha-1.0.0.zip'},
            ],
            authors: [{name: 'Ann', url: 'https://ann.example'}],
            tags: ['editor'],
            screenshots: [{url: 'https://apps.example/alpha.png', caption: 'Editor'}],
            resources: [{url: 'https://github.com/example/alpha', label: 'GitHub', icon: 'github'}],
        }),
    ],
};

describe('app_store_store', () => {
    it('flattens a repository index into sorted App rows', () => {
        const apps = parseRepositoryApps(feed, repository);

        expect(apps.map((app) => app.name)).toEqual(['Alpha', 'Beta']);
        expect(apps[0]).toMatchObject({
            id: 'com.example.alpha',
            repository,
            mostRecentVersion: {version: '2.0.0'},
            badge: {label: 'New', color: 'primary'},
            tags: ['editor'],
            screenshots: [{url: 'https://apps.example/alpha.png', caption: 'Editor'}],
        });
        expect(apps[1].resources).toEqual([]);
        expect(apps[1].screenshots).toEqual([]);
        expect('official' in apps[0]).toBe(false);
    });

    it('rejects a malformed index', () => {
        expect(() => parseRepositoryApps({apps: [{id: 'no-rest'}]}, repository)).toThrow();
    });

    it('fetches every repository and flattens them into the store', async () => {
        const other: AppStoreRepository = {name: 'other', url: 'https://other.example/apps.json'};
        const fetchMock = jest.fn((url: string) =>
            Promise.resolve({
                json: async () => (url === other.url ? {apps: [rawApp({id: 'other.app', name: 'Other'})]} : feed),
            }),
        );
        (globalThis as {fetch?: unknown}).fetch = fetchMock;

        await loadAppStore([repository, other]);

        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(getAppStoreState().loaded).toBe(true);
        expect(getAppStoreState().apps.map((app) => app.name)).toEqual(['Alpha', 'Beta', 'Other']);
        expect(getAppById('com.example.alpha')?.repository).toBe(repository);
    });

    it('drops a repository that cannot be fetched and still finishes loading', async () => {
        const broken: AppStoreRepository = {name: 'broken', url: 'https://broken.example/apps.json'};
        const fetchMock = jest.fn((url: string) =>
            url === broken.url ? Promise.reject(new Error('offline')) : Promise.resolve({json: async () => feed}),
        );
        (globalThis as {fetch?: unknown}).fetch = fetchMock;

        await loadAppStore([repository, broken]);

        expect(getAppStoreState().loaded).toBe(true);
        expect(getAppStoreState().apps.map((app) => app.name)).toEqual(['Alpha', 'Beta']);
    });

    it('is single-flight while a load is pending', async () => {
        let resolveFetch: (value: {json: () => Promise<typeof feed>}) => void = () => {};
        const fetchMock = jest.fn(
            () =>
                new Promise((resolve) => {
                    resolveFetch = resolve;
                }),
        );
        (globalThis as {fetch?: unknown}).fetch = fetchMock;

        const first = loadAppStore([repository]);
        const second = loadAppStore([repository]);
        resolveFetch({json: async () => feed});
        await Promise.all([first, second]);

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('does not emit a no-op loaded write', () => {
        setAppStoreLoaded(true);
        const seen: boolean[] = [];
        const sub = observeAppStore().subscribe((state) => seen.push(state.loaded));
        setAppStoreLoaded(true);
        sub.unsubscribe();

        expect(seen).toEqual([true]);
    });
});
