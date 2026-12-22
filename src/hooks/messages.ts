import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {shallowEqual} from '@/lib/shallow_equal';
import {subject, type MessagesState} from '@plaatfm/core/store/messages_store';

/**
 * Subscribe to the process-local messages/toast list. Same pattern as
 * refs/mattermost-mobile app/hooks (subscribe on mount, unsubscribe on unmount).
 */
export const useMessages = () => {
    const [state, setState] = useState<MessagesState>(subject.value);

    useDidMount(() => {
        const sub = subject.pipe(distinctUntilChanged(shallowEqual)).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
