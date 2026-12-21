import {
    DEFAULT_ALLOW,
    getRegularAppsList,
    regularAppFor,
    observeRegularApps,
    resolveRegularAppUrl,
    setRegularAppsList,
} from '@plaatfm/extension-system/external-apps/regularApps_store';

const app = (id: string, url = `/api/apps/${id}`) => ({id, url});

describe('regularApps_store', () => {
    beforeEach(() => setRegularAppsList([]));

    it('starts empty', () => {
        expect(getRegularAppsList()).toEqual([]);
        expect(regularAppFor('x')).toBeUndefined();
    });

    it('setRegularAppsList stores the list immutably', () => {
        const list = [app('files'), app('photos')];
        setRegularAppsList(list);
        expect(getRegularAppsList().map((a) => a.id)).toEqual(['files', 'photos']);
        expect(getRegularAppsList()).not.toBe(list);
    });

    it('regularAppFor finds by id', () => {
        setRegularAppsList([app('files'), app('photos')]);
        expect(regularAppFor('photos')?.id).toBe('photos');
        expect(regularAppFor('missing')).toBeUndefined();
        expect(regularAppFor(undefined)).toBeUndefined();
    });

    it('resolveRegularAppUrl keeps absolute urls and prefixes relative ones', () => {
        expect(resolveRegularAppUrl(app('a', 'https://example.test/app'), 'https://srv.test')).toBe(
            'https://example.test/app',
        );
        expect(resolveRegularAppUrl(app('a', '/api/apps/a'), 'https://srv.test/')).toBe('https://srv.test/api/apps/a');
    });

    it('notifies subscribers on every change', () => {
        const seen: number[] = [];
        const sub = observeRegularApps().subscribe((s) => seen.push(s.list.length));
        setRegularAppsList([app('a')]);
        setRegularAppsList([]);
        sub.unsubscribe();
        expect(seen).toEqual([0, 1, 0]);
    });

    it('exposes the default allow string', () => {
        expect(DEFAULT_ALLOW).toContain('clipboard-read');
    });
});
