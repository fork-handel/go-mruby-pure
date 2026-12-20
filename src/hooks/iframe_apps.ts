import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@/hooks/useDidMount';
import {observeIframeApps, getIframeAppsState, type IframeApp} from '@/store/iframe_apps_store';

/**
 * Narrows by value before `setState`: the store hands out a new object on
 * every write, so identity is the only slice this whole-state hook can narrow.
 */
export const useIframeApps = () => {
    const [state, setState] = useState<{list: IframeApp[]}>(getIframeAppsState);

    useDidMount(() => {
        const sub = observeIframeApps().pipe(distinctUntilChanged()).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};

export type {IframeApp};
