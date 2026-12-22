import {
    clearDetailsPaneSidebar,
    getDetailsPane,
    observeDetailsPane,
    setDetailsPaneSidebar,
} from '@plaatfm/core/store/details_pane_store';

describe('details_pane_store', () => {
    const owner = Symbol('details');
    const other = Symbol('other');

    beforeEach(() => {
        const current = getDetailsPane().owner;
        if (current) {
            clearDetailsPaneSidebar(current);
        }
    });

    it('keeps the newest registration and ignores a stale clear', () => {
        setDetailsPaneSidebar(owner, 'first');
        setDetailsPaneSidebar(other, 'second');

        clearDetailsPaneSidebar(owner);
        expect(getDetailsPane().node).toBe('second');

        clearDetailsPaneSidebar(other);
        expect(getDetailsPane().node).toBe(null);
    });

    it('does not emit when the registration is unchanged', () => {
        const seen: unknown[] = [];
        const sub = observeDetailsPane().subscribe((state) => seen.push(state.node));

        setDetailsPaneSidebar(owner, 'pane');
        setDetailsPaneSidebar(owner, 'pane');

        expect(seen).toEqual([null, 'pane']);
        sub.unsubscribe();
    });
});
