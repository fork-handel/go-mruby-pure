import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {shallowEqual} from '@/lib/shallow_equal';
import {subject, type SideBarState} from '@plaatfm/core/store/side_bar_store';

export const useSideBar = () => {
    const [state, setState] = useState<SideBarState>(subject.value);

    useDidMount(() => {
        const sub = subject.pipe(distinctUntilChanged(shallowEqual)).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
