import {useState} from 'react';
import {of as of$} from 'rxjs';
import {distinctUntilChanged, switchMap} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {getNotificationsSubject} from '@plaatfm/core/store/notifications_store';

/**
 * Narrows each consumed slice before `setState`, the shape of
 * refs/mattermost-mobile/app/hooks/teams_loading.ts: the server is part of the
 * hook API and unrelated writes do not re-render.
 */
export const useNotifications = (serverUrl: string) => {
    const subject = getNotificationsSubject(serverUrl);
    const [notifications, setNotifications] = useState(subject.value.notifications);
    const [loading, setLoading] = useState(subject.value.loading);

    useDidMount(() => {
        const notificationsSub = subject
            .pipe(
                switchMap((s) => of$(s.notifications)),
                distinctUntilChanged(),
            )
            .subscribe(setNotifications);
        const loadingSub = subject
            .pipe(
                switchMap((s) => of$(s.loading)),
                distinctUntilChanged(),
            )
            .subscribe(setLoading);

        return () => {
            notificationsSub.unsubscribe();
            loadingSub.unsubscribe();
        };
    });

    return {notifications, loading};
};
