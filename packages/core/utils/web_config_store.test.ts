import {getWebConfig, getWebConfigSubject, loadWebConfig, setWebConfig} from '@plaatfm/core/utils/web_config_store';

const A = 'https://a.example';
const B = 'https://b.example';

describe('web_config_store', () => {
    beforeEach(() => {
        const defaults = {yjsServerUrl: '', copilotRuntimeUrl: ''};
        setWebConfig(A, defaults);
        setWebConfig(B, defaults);
    });

    it('exposes defaults per server', () => {
        expect(getWebConfig(A)).toEqual({yjsServerUrl: '', copilotRuntimeUrl: ''});
        expect(getWebConfig(B)).toEqual({yjsServerUrl: '', copilotRuntimeUrl: ''});
    });

    it('setWebConfig merges per server and emits a new state', () => {
        const before = getWebConfig(A);
        setWebConfig(A, {yjsServerUrl: 'wss://yjs.example'});
        expect(getWebConfig(A)).not.toBe(before);
        expect(getWebConfig(A)).toEqual({yjsServerUrl: 'wss://yjs.example', copilotRuntimeUrl: ''});
        expect(getWebConfig(B)).toEqual({yjsServerUrl: '', copilotRuntimeUrl: ''});
        expect(before.yjsServerUrl).toBe('');
    });

    it('notifies subscribers on every change, and only for their server', () => {
        const seenA: string[] = [];
        const seenB: string[] = [];
        const subA = getWebConfigSubject(A).subscribe((s) => seenA.push(s.yjsServerUrl));
        const subB = getWebConfigSubject(B).subscribe((s) => seenB.push(s.yjsServerUrl));
        setWebConfig(A, {yjsServerUrl: 'a'});
        setWebConfig(A, {yjsServerUrl: 'b'});
        setWebConfig(B, {yjsServerUrl: 'other'});
        subA.unsubscribe();
        subB.unsubscribe();
        expect(seenA).toEqual(['', 'a', 'b']);
        expect(seenB).toEqual(['', 'other']);
    });

    it('does not emit a no-op write', () => {
        setWebConfig(A, {yjsServerUrl: 'a'});
        const seen: string[] = [];
        const sub = getWebConfigSubject(A).subscribe((s) => seen.push(s.yjsServerUrl));
        setWebConfig(A, {yjsServerUrl: 'a'});
        sub.unsubscribe();
        expect(seen).toEqual(['a']);
    });

    it('loadWebConfig reads options from /config.json into that server', async () => {
        const fetchMock = jest.fn().mockResolvedValue({
            json: async () => ({options: {yjsServerUrl: 'wss://y', copilotRuntimeUrl: 'https://c'}}),
        });
        (globalThis as {fetch?: typeof fetch}).fetch = fetchMock as unknown as typeof fetch;

        await loadWebConfig(A);

        expect(fetchMock).toHaveBeenCalledWith('https://a.example/config.json');
        expect(getWebConfig(A)).toEqual({yjsServerUrl: 'wss://y', copilotRuntimeUrl: 'https://c'});
        expect(getWebConfig(B)).toEqual({yjsServerUrl: '', copilotRuntimeUrl: ''});
    });

    it('loadWebConfig leaves that server at defaults when config.json is unreachable', async () => {
        const fetchMock = jest.fn().mockRejectedValue(new Error('nope'));
        (globalThis as {fetch?: typeof fetch}).fetch = fetchMock as unknown as typeof fetch;
        setWebConfig(A, {yjsServerUrl: 'keep', copilotRuntimeUrl: 'https://c'});

        await loadWebConfig(A);

        expect(getWebConfig(A)).toEqual({yjsServerUrl: '', copilotRuntimeUrl: ''});
    });

    it('loadWebConfig does nothing when serverUrl is empty', async () => {
        const fetchMock = jest.fn();
        (globalThis as {fetch?: typeof fetch}).fetch = fetchMock as unknown as typeof fetch;

        await loadWebConfig('');

        expect(fetchMock).not.toHaveBeenCalled();
        expect(getWebConfig('')).toEqual({yjsServerUrl: '', copilotRuntimeUrl: ''});
    });

    it("keeps each server's config when loads overlap", async () => {
        let resolveOld!: (value: unknown) => void;
        const oldFetch = jest.fn(
            () =>
                new Promise((resolve) => {
                    resolveOld = resolve;
                }),
        );
        const newFetch = jest.fn().mockResolvedValue({
            json: async () => ({options: {yjsServerUrl: 'wss://new', copilotRuntimeUrl: 'https://new'}}),
        });
        const fetchMock = jest.fn().mockImplementation((url: string) => {
            if (String(url).includes('old.example')) {
                return oldFetch();
            }
            return newFetch();
        });
        (globalThis as {fetch?: typeof fetch}).fetch = fetchMock as unknown as typeof fetch;

        const oldLoad = loadWebConfig('https://old.example');
        await loadWebConfig('https://new.example');

        resolveOld({json: async () => ({options: {yjsServerUrl: 'wss://old', copilotRuntimeUrl: 'https://old'}})});
        await oldLoad;

        expect(getWebConfig('https://new.example')).toEqual({
            yjsServerUrl: 'wss://new',
            copilotRuntimeUrl: 'https://new',
        });
        expect(getWebConfig('https://old.example')).toEqual({
            yjsServerUrl: 'wss://old',
            copilotRuntimeUrl: 'https://old',
        });
    });

    it("keeps each server's config when an earlier load fails late", async () => {
        let rejectOld!: (reason?: unknown) => void;
        const oldFetch = jest.fn(
            () =>
                new Promise((_resolve, reject) => {
                    rejectOld = reject;
                }),
        );
        const newFetch = jest.fn().mockResolvedValue({
            json: async () => ({options: {yjsServerUrl: 'wss://new', copilotRuntimeUrl: ''}}),
        });
        const fetchMock = jest.fn().mockImplementation((url: string) => {
            if (String(url).includes('old.example')) {
                return oldFetch();
            }
            return newFetch();
        });
        (globalThis as {fetch?: typeof fetch}).fetch = fetchMock as unknown as typeof fetch;

        const oldLoad = loadWebConfig('https://old.example');
        await loadWebConfig('https://new.example');

        rejectOld(new Error('old failed'));
        await oldLoad;

        expect(getWebConfig('https://new.example')).toEqual({yjsServerUrl: 'wss://new', copilotRuntimeUrl: ''});
        expect(getWebConfig('https://old.example')).toEqual({yjsServerUrl: '', copilotRuntimeUrl: ''});
    });
});
