import AdwStatusPage from '@/components/adw/AdwStatusPage';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Port of web-runtime/src/components/Topbar/Notifications.vue — the list behind
 * the bell button. NotificationBell.tsx is the data source: it reads from the
 * notifications store (src/store/notifications_store.ts) and triggers
 * actions/remote/notification. This stays presentational — data and the
 * mark-all-read action come in as props — since SSE isn't ported
 * (NotificationBell polls instead of listening for MESSAGE_TYPE.NOTIFICATION).
 */
export type NotificationItem = {
    notification_id: string;
    subject: string;
    /** Rich message with `{user}`/`{resource}`/… placeholders already resolved by the caller. */
    message?: string;
    datetime: string;
    link?: string;
    object_type?: string;
    userId?: string;
    userDisplayName?: string;
};

export default function Notifications({
    notifications,
    loading = false,
    onMarkAllRead,
    onPressItem,
}: {
    notifications: NotificationItem[];
    loading?: boolean;
    /** Called with every notification id, mirroring `deleteNotificationsTask`. */
    onMarkAllRead?: (ids: string[]) => void;
    onPressItem?: (item: NotificationItem) => void;
}) {
    return (
        <GtkBox className='w-full'>
            {notifications.length ? (
                <GtkBox className='flex-row justify-end pb-2'>
                    <GtkButton
                        accessibilityRole='button'
                        onPress={() => onMarkAllRead?.(notifications.map((n) => n.notification_id))}
                    >
                        <GtkLabel className=''>Mark all as read</GtkLabel>
                    </GtkButton>
                </GtkBox>
            ) : null}

            {loading ? (
                <GtkBox className='items-center py-4'>
                    <AdwSpinner />
                </GtkBox>
            ) : !notifications.length ? (
                <AdwStatusPage icon='bell' compact title='Nothing new' className='py-4' />
            ) : (
                notifications.map((item, index) => (
                    <GtkButton
                        key={item.notification_id}
                        accessibilityRole={onPressItem && item.link ? 'link' : undefined}
                        onPress={() => onPressItem?.(item)}
                        className={`flex-row items-start gap-2 px-4 py-2 ${
                            index + 1 !== notifications.length ? 'border-b' : ''
                        }`}
                    >
                        <GtkImage name='user' className='' />
                        <GtkBox className='min-w-0 flex-1'>
                            {!item.message ? <GtkLabel className=''>{item.subject}</GtkLabel> : null}
                            {item.message ? <GtkLabel className=''>{item.message}</GtkLabel> : null}
                            {item.link && item.object_type !== 'local_share' ? (
                                <GtkLabel className='mt-1 truncate' numberOfLines={1}>
                                    {item.link}
                                </GtkLabel>
                            ) : null}
                            {item.datetime ? (
                                <GtkLabel className='mt-1'>{new Date(item.datetime).toLocaleString()}</GtkLabel>
                            ) : null}
                        </GtkBox>
                    </GtkButton>
                ))
            )}
        </GtkBox>
    );
}
