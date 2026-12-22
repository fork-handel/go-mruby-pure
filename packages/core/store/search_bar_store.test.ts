import {closeSearch, getSearchBar, openSearch, setSearchTerm, subject, toggleSearch} from '@plaatfm/core/store/search_bar_store';

describe('search_bar_store', () => {
    beforeEach(() => subject.next({active: false, term: ''}));

    it('toggles active and clears term when closing via toggle', () => {
        toggleSearch();
        expect(getSearchBar()).toEqual({active: true, term: ''});
        setSearchTerm('hello');
        toggleSearch();
        expect(getSearchBar()).toEqual({active: false, term: ''});
    });

    it('open is idempotent and setSearchTerm updates term', () => {
        openSearch();
        openSearch();
        setSearchTerm('abc');
        expect(getSearchBar()).toEqual({active: true, term: 'abc'});
    });

    it('closeSearch resets to default', () => {
        openSearch();
        setSearchTerm('x');
        closeSearch();
        expect(getSearchBar()).toEqual({active: false, term: ''});
    });

    it('notifies subscribers on changes', () => {
        const seen: boolean[] = [];
        const sub = subject.subscribe((s) => seen.push(s.active));
        openSearch();
        closeSearch();
        sub.unsubscribe();
        expect(seen).toEqual([false, true, false]);
    });
});
