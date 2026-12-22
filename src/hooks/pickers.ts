import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {shallowEqual} from '@/lib/shallow_equal';
import {subject, type PickerState} from '@plaatfm/core/utils/pickers_store';

/**
 * Subscribe to the picker store. Same shape as other hooks (uploads/theme).
 */
export const usePickerState = () => {
    const [state, setState] = useState<PickerState>(subject.value);

    useDidMount(() => {
        const sub = subject.pipe(distinctUntilChanged(shallowEqual)).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
