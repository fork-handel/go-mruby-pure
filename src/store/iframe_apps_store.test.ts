import {
    DEFAULT_ALLOW,
    getIframeAppsList,
    iframeAppFor,
    observeIframeApps,
    resolveIframeUrl,
    setIframeAppsList,
} from '@/store/iframe_apps_store';

const app = (id: string, url = `/api/apps/${id}`) => ({id, url});

describe('iframe_apps_store', () => {
    beforeEach(() => setIframeAppsList([]));

    it('starts empty', () => {
        expect(getIframeAppsList()).toEqual([]);
        expect(iframeAppFor('x')).toBeUndefined();
    });

    it('setIframeAppsList stores the list immutably', () => {
        const list = [app('files'), app('photos')];
        setIframeAppsList(list);
        expect(getIframeAppsList().map((a) => a.id)).toEqual(['files', 'photos']);
        expect(getIframeAppsList()).not.toBe(list);
    });

    it('iframeAppFor finds by id', () => {
        setIframeAppsList([app('files'), app('photos')]);
        expect(iframeAppFor('photos')?.id).toBe('photos');
        expect(iframeAppFor('missing')).toBeUndefined();
        expect(iframeAppFor(undefined)).toBeUndefined();
    });

    it('resolveIframeUrl keeps absolute urls and prefixes relative ones', () => {
        expect(resolveIframeUrl(app('a', 'https://example.test/app'), 'https://srv.test')).toBe(
            'https://example.test/app',
        );
        expect(resolveIframeUrl(app('a', '/api/apps/a'), 'https://srv.test/')).toBe('https://srv.test/api/apps/a');
    });

    it('notifies subscribers on every change', () => {
        const seen: number[] = [];
        const sub = observeIframeApps().subscribe((s) => seen.push(s.list.length));
        setIframeAppsList([app('a')]);
        setIframeAppsList([]);
        sub.unsubscribe();
        expect(seen).toEqual([0, 1, 0]);
    });

    it('exposes the default allow string', () => {
        expect(DEFAULT_ALLOW).toContain('clipboard-read');
    });
});
