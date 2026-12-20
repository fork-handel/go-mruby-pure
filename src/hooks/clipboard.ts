import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@/hooks/useDidMount';
import {shallowEqual} from '@/lib/shallow_equal';
import {subject, type ClipboardState} from '@/store/clipboard_store';

/**
 * Same shape as refs/mattermost-mobile/app/hooks/fetching_thread.ts:
 * subscribe on mount, unsubscribe on unmount, re-render on each `next()`.
 */
export const useClipboard = () => {
    const [state, setState] = useState<ClipboardState>(subject.value);

    useDidMount(() => {
        const sub = subject.pipe(distinctUntilChanged(shallowEqual)).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
