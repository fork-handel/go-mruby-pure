import {BehaviorSubject} from 'rxjs';

import type {Resource} from '@plaatfm/core/client/rest/webdav';

export type ClipboardAction = 'cut' | 'copy';

export type ClipboardState = {
    action: ClipboardAction | null;
    driveId: string | null;
    resources: Resource[];
};

const DEFAULT_STATE: ClipboardState = {
    action: null,
    driveId: null,
    resources: [],
};

/**
 * Category B (process-local, not server data): the cut/copy buffer behind the
 * Paste action. Same shape as refs/mattermost-mobile/app/store/fetching_thread_store.ts
 * -- a BehaviorSubject holding immutable state; every change is a `next()`.
 * Read it in React through `useClipboard()` (src/hooks/clipboard.ts).
 */
export const subject = new BehaviorSubject<ClipboardState>(DEFAULT_STATE);

export const getClipboard = () => subject.value;

export const hasClipboard = () => subject.value.resources.length > 0;

export function copyToClipboard(driveId: string, resources: Resource[]) {
    subject.next({action: 'copy', driveId, resources: [...resources]});
}

export function cutToClipboard(driveId: string, resources: Resource[]) {
    subject.next({action: 'cut', driveId, resources: [...resources]});
}

export function clearClipboard() {
    subject.next(DEFAULT_STATE);
}

/** A cut resource is drawn at 60% opacity in the list, as `isResourceCut` does in web. */
export const isCut = (id: string) => {
    const {action, resources} = subject.value;
    return action === 'cut' && resources.some((r) => r.id === id);
};
