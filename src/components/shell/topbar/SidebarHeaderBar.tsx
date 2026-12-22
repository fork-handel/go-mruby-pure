import {
    APP_HEADER_SIDEBAR_END,
    APP_HEADER_SIDEBAR_START,
    APP_RUNTIME_HEADER_LEFT,
} from '@plaatfm/extension-system/extension-points';
import {useEffect, useState} from 'react';
import {Linking} from 'react-native';
import type {Notification} from '@plaatfm/core/client/rest/ocs';
import AdwHeaderBar from '@plaatfm/ui/AdwHeaderBar';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkMenuButton from '@plaatfm/ui/GtkMenuButton';
import GtkModelButton from '@plaatfm/ui/GtkModelButton';
import GtkPopoverMenu, {GtkPopoverSeparator} from '@plaatfm/ui/GtkPopoverMenu';
import CustomComponentTarget from '@/extensions/CustomComponentTarget';
import {useAnchor} from '@plaatfm/ui/Popover';
import AppSwitcher from '@/components/shell/topbar/AppSwitcher';
import Notifications, {type NotificationItem} from '@/components/shell/topbar/Notifications';
import {fetchNotifications, markNotificationsRead} from '@plaatfm/core/commands/remote/notification';
import {logout} from '@plaatfm/core/commands/remote/session';
import {Screens} from '@plaatfm/core/constants';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {useNotifications} from '@/hooks/notifications';
import {useSavedAccounts} from '@/hooks/saved_accounts';
import {useNavigation} from '@/hooks/navigation';
import {viewerClose} from '@plaatfm/core/store/route_store';
import {toggleSideBar} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {navigateToAccount, navigateToScreen} from '@plaatfm/core/utils/navigation';
import {cn} from '@plaatfm/ui/cn';

const FEEDBACK_URL = 'https://github.com/opencloud-eu/web/issues/new/choose';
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
 * The sidebar pane's header bar, as nautilus-window.blp arranges its own: a
 * search toggle at the start, the title in the middle, and the one main menu
 * at the end. The menu belongs to this pane -- the content bar carries the
 * location and the view's controls, nothing more.
 *
 * The app list is not in this menu: the title is the switcher, and the GTK
 * shell draws the same line ("The app entries drive the title dropdown;
 * everything else is the app's own menu").
 */
export default function SidebarHeaderBar({appId}: {appId: string}) {
    const {viewing} = useNavigation();
    const menu = useAnchor();
    const [pane, setPane] = useState<'root' | 'notifications'>('root');

    const serverUrl = useServerUrl();
    const {notifications, loading: isLoading} = useNotifications(serverUrl);
    const {open: detailsOpen} = useSideBar();
    const servers = useSavedAccounts();
    const signedIn = !!serverUrl;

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

    const close = () => {
        menu.close();
        setPane('root');
    };

    return (
        <>
            <AdwHeaderBar
                accessibilityRole='header'
                accessibilityLabel='Sidebar'
                showCloseButton={viewing}
                onClose={() => viewerClose.run?.()}
                className='bg-sidebar-bg-color text-sidebar-fg-color'
                start={
                    <>
                        <CustomComponentTarget extensionPoint={APP_HEADER_SIDEBAR_START} />
                        <GtkBox ref={menu.ref} collapsable={false}>
                            <GtkMenuButton
                                icon='menu'
                                open={!!menu.anchor}
                                accessibilityLabel='Main menu'
                                testID='Main menu'
                                onPress={menu.open}
                            />
                        </GtkBox>
                    </>
                }
                title={<AppSwitcher appId={appId} />}
                end={
                    <>
                        <CustomComponentTarget extensionPoint={APP_HEADER_SIDEBAR_END} />
                        {/* The "Search Everywhere" toggle registers itself at
                `app.runtime.header.left` (extensions/searchProvider.ts);
                the id is upstream's and stays, but it is drawn on the right so
                it does not sit under the menu. */}
                        <CustomComponentTarget extensionPoint={APP_RUNTIME_HEADER_LEFT} />
                    </>
                }
            />

            <GtkPopoverMenu anchor={menu.anchor} onClose={close}>
                {pane === 'root' ? (
                    <>
                        <GtkModelButton
                            label='Notifications'
                            submenu
                            badge={notifications.length || undefined}
                            onPress={() => setPane('notifications')}
                        />
                        <GtkModelButton
                            label='Show Details Sidebar'
                            checked={detailsOpen}
                            onPress={() => {
                                toggleSideBar();
                                close();
                            }}
                        />
                        <GtkModelButton
                            label='Send Feedback'
                            onPress={() => {
                                close();
                                void Linking.openURL(FEEDBACK_URL);
                            }}
                        />
                        <GtkPopoverSeparator />

                        {servers.length > 1 || signedIn ? (
                            <GtkModelButton
                                label='Servers'
                                badge={servers.length > 1 ? servers.length : undefined}
                                onPress={() => {
                                    close();
                                    navigateToScreen(Screens.SERVER_SWITCHER);
                                }}
                            />
                        ) : null}

                        {signedIn ? (
                            <>
                                <GtkModelButton
                                    label='Preferences'
                                    onPress={() => {
                                        close();
                                        navigateToAccount();
                                    }}
                                />
                                <GtkModelButton
                                    label='Log out'
                                    testID='Log out'
                                    onPress={() => {
                                        close();
                                        void (serverUrl && logout(serverUrl, undefined));
                                    }}
                                />
                            </>
                        ) : (
                            <GtkModelButton
                                label='Log in'
                                testID='Log in'
                                onPress={() => {
                                    close();
                                    navigateToScreen(Screens.SERVER);
                                }}
                            />
                        )}
                    </>
                ) : (
                    <>
                        <GtkModelButton label='Back' onPress={() => setPane('root')} />
                        <GtkPopoverSeparator />
                        <GtkBox className='max-h-96'>
                            <Notifications
                                notifications={notifications.map(toItem)}
                                loading={isLoading}
                                onMarkAllRead={(ids) => serverUrl && void markNotificationsRead(serverUrl, ids)}
                                onPressItem={(item) => item.link && Linking.openURL(item.link)}
                            />
                        </GtkBox>
                    </>
                )}
            </GtkPopoverMenu>
        </>
    );
}
