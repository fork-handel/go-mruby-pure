import {useState} from 'react';
import {distinctUntilChanged, map} from 'rxjs/operators';

import useDidMount from '@/hooks/useDidMount';
import {getAppById, getAppStoreState, observeAppStore} from '@/store/app_store_store';

import type {App} from '@/components/logged_in/app-store/types';

/**
 * Slices of the App Store catalogue. The store is a whole-state subject, so
 * each hook narrows to what its consumer renders before `setState`
 * (specs/10 §2, the shape of refs/mattermost-mobile/app/hooks/fetching_thread.ts).
 */
export const useAppStoreApps = () => {
    const [apps, setApps] = useState<App[]>(() => getAppStoreState().apps);

    useDidMount(() => {
        const sub = observeAppStore()
            .pipe(
                map((state) => state.apps),
                distinctUntilChanged(),
            )
            .subscribe(setApps);
        return () => sub.unsubscribe();
    });

    return apps;
};

export const useAppStoreLoaded = () => {
    const [loaded, setLoaded] = useState(() => getAppStoreState().loaded);

    useDidMount(() => {
        const sub = observeAppStore()
            .pipe(
                map((state) => state.loaded),
                distinctUntilChanged(),
            )
            .subscribe(setLoaded);
        return () => sub.unsubscribe();
    });

    return loaded;
};

export const useAppById = (appId: string) => {
    const [app, setApp] = useState<App | undefined>(() => getAppById(appId));

    useDidMount(() => {
        const sub = observeAppStore()
            .pipe(
                map((state) => state.apps.find((entry) => entry.id === appId)),
                distinctUntilChanged(),
            )
            .subscribe(setApp);
        return () => sub.unsubscribe();
    });

    return app;
};
