import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@/hooks/useDidMount';
import {observeRegularApps, getRegularAppsState, type RegularApp} from '@plaatfm/extension-system/external-apps/regularApps_store';

/**
 * Narrows by value before `setState`: the store hands out a new object on
 * every write, so identity is the only slice this whole-state hook can narrow.
 */
export const useRegularApps = () => {
    const [state, setState] = useState<{list: RegularApp[]}>(getRegularAppsState);

    useDidMount(() => {
        const sub = observeRegularApps().pipe(distinctUntilChanged()).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};

export type {RegularApp};
