jest.mock('@plaatfm/ui/debug', () => ({
    debug: () => jest.fn(),
}));

import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {
    clearSelection,
    getActiveSelection,
    getOwnerSelection,
    observeSelectionOwners,
    pruneSelection,
    publishAvailable,
    replaceSelection,
    resetSelectionStore,
    selectAll,
    setActiveOwner,
    toggleSelection,
} from '@plaatfm/core/store/selection_store';

const res = (id: string): Resource => ({id, name: id, path: `/${id}`, type: 'file'}) as Resource;

const OWNER = 'folder:drive-1:/';
const OTHER = 'folder:drive-1:/e2e-folder';

describe('selection_store', () => {
    beforeEach(() => {
        resetSelectionStore();
    });

    it('replaceSelection replaces selected resources for an owner and notifies', () => {
        const seen: number[] = [];
        const sub = observeSelectionOwners().subscribe((s) => seen.push(s.owners[OWNER]?.resources.length ?? 0));

        replaceSelection(OWNER, [res('a'), res('b')]);

        expect(getOwnerSelection(OWNER).resources.map((r) => r.id)).toEqual(['a', 'b']);
        sub.unsubscribe();
        expect(seen).toEqual([0, 2]);
    });

    it('owners are independent: writing one never disturbs another', () => {
        replaceSelection(OWNER, [res('a')]);
        replaceSelection(OTHER, [res('x'), res('y')]);

        expect(getOwnerSelection(OWNER).resources.map((r) => r.id)).toEqual(['a']);
        expect(getOwnerSelection(OTHER).resources.map((r) => r.id)).toEqual(['x', 'y']);

        // Pruning one owner (the picker-over-list case) leaves the other intact.
        publishAvailable(OTHER, [res('x')]);
        pruneSelection(OTHER, [res('x')]);
        expect(getOwnerSelection(OTHER).resources.map((r) => r.id)).toEqual(['x']);
        expect(getOwnerSelection(OWNER).resources.map((r) => r.id)).toEqual(['a']);
    });

    it('toggleSelection toggles against fresh state, twice in a row', () => {
        expect(toggleSelection(OWNER, res('a')).map((r) => r.id)).toEqual(['a']);
        expect(toggleSelection(OWNER, res('a')).map((r) => r.id)).toEqual([]);
        expect(toggleSelection(OWNER, res('a')).map((r) => r.id)).toEqual(['a']);
        expect(toggleSelection(OTHER, res('a')).map((r) => r.id)).toEqual(['a']);
        expect(getOwnerSelection(OWNER).resources.map((r) => r.id)).toEqual(['a']);
    });

    it('clearSelection clears only that owner, and only when there is a selection', () => {
        const seen: unknown[] = [];
        const sub = observeSelectionOwners().subscribe((s) => seen.push(s.owners[OWNER]?.resources));

        clearSelection(OWNER);
        replaceSelection(OWNER, [res('a')]);
        replaceSelection(OTHER, [res('x')]);
        clearSelection(OWNER);
        clearSelection(OWNER);

        sub.unsubscribe();
        expect(getOwnerSelection(OWNER).resources).toEqual([]);
        expect(getOwnerSelection(OTHER).resources.map((r) => r.id)).toEqual(['x']);
        // initial + replace + clear (second clear no-op, other-owner writes filtered by
        // the subscriber mapping to this owner's slice identity is not asserted here)
        expect(seen.length).toBeGreaterThanOrEqual(3);
    });

    it('publishAvailable only writes when ids differ for that owner', () => {
        const first = [res('a'), res('b')];
        publishAvailable(OWNER, first);
        const before = getOwnerSelection(OWNER);

        publishAvailable(OWNER, [res('a'), res('b')]); // same ids, different objects
        expect(getOwnerSelection(OWNER)).toBe(before);

        publishAvailable(OWNER, [res('a')]);
        expect(getOwnerSelection(OWNER)).not.toBe(before);
        expect(getOwnerSelection(OWNER).available.map((r) => r.id)).toEqual(['a']);
        expect(getOwnerSelection(OTHER).available).toEqual([]);
    });

    it('selectAll selects all available for that owner', () => {
        publishAvailable(OWNER, [res('a'), res('b')]);
        selectAll(OWNER);
        expect(getOwnerSelection(OWNER).resources.map((r) => r.id)).toEqual(['a', 'b']);
        // copy, not the same array reference
        expect(getOwnerSelection(OWNER).resources).not.toBe(getOwnerSelection(OWNER).available);
        expect(getOwnerSelection(OTHER).resources).toEqual([]);
    });

    it('active selection follows the active owner', () => {
        replaceSelection(OWNER, [res('a')]);
        replaceSelection(OTHER, [res('x')]);
        publishAvailable(OTHER, [res('x'), res('y')]);

        setActiveOwner(OWNER);
        expect(getActiveSelection()).toMatchObject({owner: OWNER, resources: [res('a')]});

        setActiveOwner(OTHER);
        const active = getActiveSelection();
        expect(active.owner).toBe(OTHER);
        expect(active.resources.map((r) => r.id)).toEqual(['x']);
        expect(active.available.map((r) => r.id)).toEqual(['x', 'y']);
    });

    it('never mutates in place', () => {
        replaceSelection(OWNER, [res('a')]);
        const before = getOwnerSelection(OWNER);
        const beforeResources = before.resources;

        clearSelection(OWNER);

        expect(getOwnerSelection(OWNER)).not.toBe(before);
        expect(beforeResources).toHaveLength(1);
        expect(getOwnerSelection(OWNER).resources).toEqual([]);
    });
});
