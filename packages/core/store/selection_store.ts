import {BehaviorSubject} from 'rxjs';

import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {debug} from '@plaatfm/ui/debug';

export type SelectionOwner = string;

export type OwnerSelectionState = {resources: Resource[]; available: Resource[]};

type State = {owners: Record<string, OwnerSelectionState>; activeOwner: SelectionOwner};

const log = debug('plaat:state');

const EMPTY: OwnerSelectionState = {resources: [], available: []};

/**
 * Category B (process-local): selection keyed by owner (drive + path +
 * list instance), plus which owner is active (the focused list, for the
 * header bar and keyboard actions). Keyed like
 * refs/mattermost-mobile/app/store/fetching_thread_store.ts (per rootId)
 * and team_load_store.ts (per serverUrl): several lists can be mounted at
 * once (a picker over the files list), and a single shared selection would
 * let one list erase another's. Read it in React through the per-owner
 * selector hooks in src/hooks/selection.ts (`useSelection(owner)`,
 * `useActiveSelection()`); all read-modify-write happens in the domain
 * setters below, against fresh `subject.value`.
 */
const subject = new BehaviorSubject<State>({owners: {}, activeOwner: ''});

export function observeSelectionOwners() {
    return subject.asObservable();
}

export function getOwnerSelection(owner: SelectionOwner): OwnerSelectionState {
    return subject.value.owners[owner] ?? EMPTY;
}

export function getActiveOwner(): SelectionOwner {
    return subject.value.activeOwner;
}

export function getActiveSelection(): {owner: SelectionOwner} & OwnerSelectionState {
    const owner = subject.value.activeOwner;
    return {owner, ...getOwnerSelection(owner)};
}

export function setActiveOwner(owner: SelectionOwner) {
    if (subject.value.activeOwner !== owner) {
        subject.next({...subject.value, activeOwner: owner});
    }
}

function patch(owner: SelectionOwner, patchState: Partial<OwnerSelectionState>) {
    const prev = getOwnerSelection(owner);
    subject.next({
        ...subject.value,
        owners: {...subject.value.owners, [owner]: {...prev, ...patchState}},
    });
}

export function replaceSelection(owner: SelectionOwner, resources: Resource[]) {
    log('replaceSelection', owner, resources.length);
    patch(owner, {resources});
    return resources;
}

export function toggleSelection(owner: SelectionOwner, resource: Resource) {
    const current = getOwnerSelection(owner).resources;
    const next = current.some((r) => r.id === resource.id)
        ? current.filter((r) => r.id !== resource.id)
        : [...current, resource];
    patch(owner, {resources: next});
    return next;
}

export function clearSelection(owner: SelectionOwner) {
    if (getOwnerSelection(owner).resources.length === 0) {
        return;
    }
    patch(owner, {resources: []});
}

/**
 * The list publishes what it is showing, so Select All has something to
 * select. The list re-derives its array every render, so only write when
 * the ids differ for this owner — assigning unconditionally re-renders
 * the list and loops.
 */
export function publishAvailable(owner: SelectionOwner, resources: Resource[]) {
    const next = resources.map((r) => r.id);
    const current = getOwnerSelection(owner).available.map((r) => r.id);
    if (next.length === current.length && next.every((id, i) => id === current[i])) {
        return;
    }
    log('publishAvailable WRITE', owner, next.length);
    patch(owner, {available: resources});
}

export function pruneSelection(owner: SelectionOwner, resources: Resource[]) {
    const current = getOwnerSelection(owner).resources;
    const ids = new Set(resources.map((r) => r.id));
    const kept = current.filter((r) => ids.has(r.id));
    if (kept.length !== current.length) {
        patch(owner, {resources: kept});
    }
}

export function selectAll(owner: SelectionOwner) {
    patch(owner, {resources: [...getOwnerSelection(owner).available]});
}

export function resetSelectionStore() {
    subject.next({owners: {}, activeOwner: ''});
}
