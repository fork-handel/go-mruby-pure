jest.mock('@plaatfm/core/lib/traces', () => ({
    startTrace: jest.fn(),
    trace: jest.fn((_name: string, _meta: unknown, fn: () => void) => fn()),
}));

jest.mock('@plaatfm/ui/debug', () => ({
    debug: () => jest.fn(),
}));

import {startTrace} from '@plaatfm/core/lib/traces';
import {getNavigation, resetRouteState, setRoute, setViewing, viewerClose} from '@plaatfm/core/store/route_store';

describe('route_store', () => {
    beforeEach(() => {
        resetRouteState();
        jest.clearAllMocks();
    });

    it('setRoute updates route and derives app segment', () => {
        setRoute('/files/spaces/personal/docs');
        expect(getNavigation()).toEqual({
            route: '/files/spaces/personal/docs',
            app: 'files',
            viewing: false,
        });
    });

    it('setRoute starts a trace only when route changes', () => {
        setRoute('/files/a');
        setRoute('/files/a');
        setRoute('/files/b');
        expect(startTrace).toHaveBeenCalledTimes(2);
    });

    it('setRoute ignores a no-op write', () => {
        setRoute('/files/a');
        const before = getNavigation();
        setRoute('/files/a');
        expect(getNavigation()).toBe(before);
    });

    it('setViewing sets viewing and stores close handler; cleanup restores', () => {
        const close = jest.fn();
        const cleanup = setViewing(close);

        expect(getNavigation().viewing).toBe(true);
        expect(viewerClose.run).toBe(close);

        cleanup();

        expect(getNavigation().viewing).toBe(false);
        expect(viewerClose.run).toBeUndefined();
    });

    it('emits a new state object on changes (no in-place mutation)', () => {
        const before = getNavigation();
        setRoute('/search');
        expect(getNavigation()).not.toBe(before);
        expect(before.route).toBe('');
    });
});
