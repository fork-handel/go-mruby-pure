import type {ReactNode} from 'react';
import {BehaviorSubject} from 'rxjs';

/**
 * The details pane's content, owned outside the extension entry.
 *
 * `sidebar` is a React element, so it is a fresh object on every render of the
 * screen that declares it. Registering it directly made the registration
 * effect rerun on every render; each rerun pushed a new array through
 * `extensionState`, every `useExtensionPoint` subscriber re-rendered, and the
 * parent rendered the screen again with another fresh element -- an endless
 * loop. The extension itself stays registered while the pane exists, and its
 * render function subscribes here for the latest content.
 *
 * One details pane exists at a time, so every screen registers under the same
 * id and the newest wins -- but then a cleanup that runs after the next screen
 * has registered would take the new pane down with the old one, which is what
 * `owner` guards.
 */
export type DetailsPaneState = {
    node: ReactNode;
    owner: symbol | null;
};

const DEFAULT_STATE: DetailsPaneState = {
    node: null,
    owner: null,
};

const subject = new BehaviorSubject<DetailsPaneState>(DEFAULT_STATE);

export const getDetailsPane = () => subject.value;

export const observeDetailsPane = () => subject.asObservable();

export function setDetailsPaneSidebar(owner: symbol, node: ReactNode) {
    const prev = subject.value;
    if (prev.owner === owner && prev.node === node) {
        return;
    }
    subject.next({node, owner});
}

export function clearDetailsPaneSidebar(owner: symbol) {
    if (subject.value.owner !== owner) {
        return;
    }
    subject.next(DEFAULT_STATE);
}
