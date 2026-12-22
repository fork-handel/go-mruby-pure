import {useEffect} from 'react';
import {Linking} from 'react-native';

import type {Notification} from '@plaatfm/core/client/rest/ocs';
import Drop from '@plaatfm/ui/Drop';
import Notifications, {type NotificationItem} from '@/components/shell/topbar/Notifications';
import {fetchNotifications, markNotificationsRead} from '@plaatfm/core/commands/remote/notification';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {useNotifications} from '@/hooks/notifications';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

const POLLING_INTERVAL = 30_000;

function toItem(n: Notification): NotificationItem {
    return {
        notification_id: n.notification_id,
        subject: n.subject,
        message: n.message,
        datetime: n.datetime,
        link: n.link,
        object_type: n.object_type,
        userId: n.messageRichParameters?.user?.id ?? n.user,
        userDisplayName: n.messageRichParameters?.user?.displayname,
    };
}

/**
 * Port of NotificationBell.vue, backed by the OCS notifications endpoint.
 * Data lives in the notifications store (src/store/notifications_store.ts);
 * this component triggers fetch/poll and renders. Polling rather than SSE.
 */
export default function NotificationBell() {
    const serverUrl = useServerUrl();
    const {notifications, loading} = useNotifications(serverUrl);

    useDidMount(() => {
        if (serverUrl) {
            void fetchNotifications(serverUrl);
        }
    });

    useEffect(() => {
        if (!serverUrl) {
            return undefined;
        }
        const id = setInterval(() => {
            void fetchNotifications(serverUrl);
        }, POLLING_INTERVAL);
        return () => clearInterval(id);
    }, [serverUrl]);

    return (
        <Drop
            label='Notifications'
            toggle={
                <GtkBox>
                    <GtkImage name='bell' className='' />
                    {notifications.length > 0 ? (
                        <GtkBox className='absolute -right-1 -top-1 h-4 min-w-4 items-center justify-center px-1'>
                            <GtkLabel className=''>{notifications.length}</GtkLabel>
                        </GtkBox>
                    ) : null}
                </GtkBox>
            }
        >
            {() => (
                <Notifications
                    notifications={notifications.map(toItem)}
                    loading={loading}
                    onMarkAllRead={(ids) => serverUrl && void markNotificationsRead(serverUrl, ids)}
                    onPressItem={(item) => item.link && Linking.openURL(item.link)}
                />
            )}
        </Drop>
    );
}
