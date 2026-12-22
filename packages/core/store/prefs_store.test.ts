jest.mock('@react-native-async-storage/async-storage', () => ({
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
}));

import {
    getPrefs,
    setSharesVisibility,
    setSort,
    setViewMode,
    setWebDavDetails,
    subject,
    toggleHiddenFiles,
} from '@plaatfm/core/store/prefs_store';

const DEFAULTS = {
    sortBy: 'name',
    sortDir: 'asc',
    showHiddenFiles: false,
    viewMode: 'resource-table',
    sharesVisibility: 'visible',
    webDavDetails: true,
} as const;

describe('prefs_store', () => {
    beforeEach(() => subject.next({...DEFAULTS}));

    it('defaults to the web defaults', () => {
        expect(getPrefs()).toEqual(DEFAULTS);
    });

    it('sets view mode', () => {
        setViewMode('resource-tiles');
        expect(getPrefs().viewMode).toBe('resource-tiles');
    });

    it('toggles sort direction when sorting by the active field', () => {
        setSort('name');
        expect(getPrefs()).toMatchObject({sortBy: 'name', sortDir: 'desc'});
        setSort('name');
        expect(getPrefs()).toMatchObject({sortBy: 'name', sortDir: 'asc'});
    });

    it('resets direction when sorting by a new field', () => {
        setSort('name');
        setSort('size');
        expect(getPrefs()).toMatchObject({sortBy: 'size', sortDir: 'asc'});
    });

    it('toggles hidden files', () => {
        toggleHiddenFiles();
        expect(getPrefs().showHiddenFiles).toBe(true);
        toggleHiddenFiles();
        expect(getPrefs().showHiddenFiles).toBe(false);
    });

    it('sets shares visibility', () => {
        setSharesVisibility('hidden');
        expect(getPrefs().sharesVisibility).toBe('hidden');
    });

    it('sets webdav details visibility', () => {
        setWebDavDetails(false);
        expect(getPrefs().webDavDetails).toBe(false);
    });

    it('does not emit when unchanged', () => {
        const seen: string[] = [];
        const sub = subject.subscribe((s) => seen.push(s.viewMode));
        setViewMode('resource-table');
        setViewMode('resource-tiles');
        setViewMode('resource-tiles');
        sub.unsubscribe();
        expect(seen).toEqual(['resource-table', 'resource-tiles']);
    });

    it('never mutates in place: each change emits a new state', () => {
        const before = getPrefs();
        setWebDavDetails(false);
        expect(getPrefs()).not.toBe(before);
        expect(before.webDavDetails).toBe(true);
    });
});
