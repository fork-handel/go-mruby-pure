import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {shallowEqual} from '@/lib/shallow_equal';
import {getNavigation, observeRoute, type RouteState} from '@plaatfm/core/store/route_store';

export const useNavigation = () => {
    const [state, setState] = useState<RouteState>(getNavigation());

    useDidMount(() => {
        const sub = observeRoute().pipe(distinctUntilChanged(shallowEqual)).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
