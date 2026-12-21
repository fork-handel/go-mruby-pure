import {useState} from 'react';

import {BehaviorSubject} from 'rxjs';

import useDidMount from '@/hooks/useDidMount';
import {DEFINE_CHROME, subscribe, type Message} from '@plaatfm/extension-system/external-apps/channel';

/**
 * What an app asks of the chrome around it. The host owns the layout, so this
 * is a request in data rather than the app drawing anything: contacts wants a
 * wider sidebar for its list, files is happy with the default.
 */
export type AppChrome = {
    /** A class (`w-sidebar`) or a pixel width. Apps send pixels -- they have no build-time class. */
    sidebarWidth?: string | number;
    /** Hide the content header bar (some screens provide their own). */
    showContentHeader?: boolean;
};

type State = {byApp: Record<string, AppChrome>};

const subject = new BehaviorSubject<State>({byApp: {}});

export const getAppChrome = (appId: string): AppChrome => subject.value.byApp[appId] ?? {};

export function setAppChrome(appId: string, chrome: AppChrome) {
    const current = subject.value;
    subject.next({
        byApp: {
            ...current.byApp,
            [appId]: {...current.byApp[appId], ...chrome},
        },
    });
}

export function clearAppChrome(appId: string) {
    const {[appId]: _removed, ...rest} = subject.value.byApp;
    subject.next({byApp: rest});
}

/** The chrome for the app on screen, live. */
export function useAppChrome(appId: string): AppChrome {
    const [state, setState] = useState<State>(subject.value);

    useDidMount(() => {
        const sub = subject.subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state.byApp[appId] ?? {};
}

/** Started once at boot, beside the contributions watcher. */
export function watchChrome() {
    return subscribe((appId: string, message: Message) => {
        if (message.event !== DEFINE_CHROME) return;
        setAppChrome(appId, (message.data ?? {}) as AppChrome);
    });
}
