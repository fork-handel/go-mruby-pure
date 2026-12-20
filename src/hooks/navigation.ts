import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@/hooks/useDidMount';
import {shallowEqual} from '@/lib/shallow_equal';
import {getNavigation, observeRoute, type RouteState} from '@/store/route_store';

export const useNavigation = () => {
    const [state, setState] = useState<RouteState>(getNavigation());

    useDidMount(() => {
        const sub = observeRoute().pipe(distinctUntilChanged(shallowEqual)).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
