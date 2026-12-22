import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {shallowEqual} from '@/lib/shallow_equal';
import {subject, type UploadTask} from '@plaatfm/core/store/uploads_store';

/**
 * Same shape as refs/mattermost-mobile/app/hooks/fetching_thread.ts:
 * subscribe on mount, unsubscribe on unmount, re-render on each `next()`.
 */
export const useUploads = () => {
    const [uploads, setUploads] = useState<UploadTask[]>(subject.value);

    useDidMount(() => {
        const sub = subject.pipe(distinctUntilChanged(shallowEqual)).subscribe(setUploads);
        return () => sub.unsubscribe();
    });

    return uploads;
};
