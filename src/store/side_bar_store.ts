import {BehaviorSubject} from 'rxjs';

/** Port of the `sideBar` Pinia store: open/closed plus the active panel. */
export type SideBarState = {
    open: boolean;
    activePanel: string;
    /**
     * A screen that governs the pane itself, rather than leaving it to the
     * toggle -- admin settings opens it whenever a row is selected. null leaves
     * `open` in charge.
     */
    forceOpen: boolean | null;
};

const DEFAULT_STATE: SideBarState = {
    open: false,
    activePanel: 'details',
    forceOpen: null,
};

export const subject = new BehaviorSubject<SideBarState>(DEFAULT_STATE);

export const getSideBar = () => subject.value;

export function toggleSideBar() {
    const s = subject.value;
    subject.next({...s, open: !s.open});
}

export function openSideBar() {
    const s = subject.value;
    subject.next({...s, open: true});
}

export function closeSideBar() {
    const s = subject.value;
    subject.next({...s, open: false});
}

export function openSideBarPanel(panel: string) {
    subject.next({...subject.value, activePanel: panel, open: true});
}

export function setSideBarForceOpen(forceOpen: boolean | null) {
    subject.next({...subject.value, forceOpen});
}
