import {BehaviorSubject} from 'rxjs';

export type SearchBarState = {
    active: boolean;
    term: string;
};

const DEFAULT_STATE: SearchBarState = {active: false, term: ''};

/**
 * Category B (process-local UI state): the content header's search mode.
 * Same shape as the other BehaviorSubject stores -- immutable updates via
 * `next()`, never in-place mutation.
 */
export const subject = new BehaviorSubject<SearchBarState>(DEFAULT_STATE);

export const getSearchBar = () => subject.value;

export function toggleSearch() {
    const current = subject.value;
    subject.next({active: !current.active, term: current.active ? '' : current.term});
}

export function openSearch() {
    const current = subject.value;
    if (current.active) return;
    subject.next({...current, active: true});
}

export function setSearchTerm(term: string) {
    const current = subject.value;
    if (current.term === term) return;
    subject.next({...current, term});
}

export function closeSearch() {
    const current = subject.value;
    if (!current.active && !current.term) return;
    subject.next(DEFAULT_STATE);
}
