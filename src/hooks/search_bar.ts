import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@/hooks/useDidMount';
import {shallowEqual} from '@/lib/shallow_equal';
import {subject, type SearchBarState} from '@/store/search_bar_store';

export const useSearchBar = () => {
    const [state, setState] = useState<SearchBarState>(subject.value);

    useDidMount(() => {
        const sub = subject.pipe(distinctUntilChanged(shallowEqual)).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
