import {APP_RUNTIME_HEADER_APP_MENU} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useEffect} from 'react';
import {Linking} from 'react-native';
import {logout} from '@plaatfm/core/commands/remote/session';
import {Screens} from '@plaatfm/core/constants';
import {toggleSearch} from '@/components/shell/topbar/GlobalSearchBar';
import {useSearchBar} from '@/hooks/search_bar';
import {fetchNotifications} from '@plaatfm/core/commands/remote/notification';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {useNotifications} from '@/hooks/notifications';
import {appMenuSections} from '@/components/shell/topbar/appMenuSections';
import {toggleSideBar} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {navigateToAccount, navigateToPath, navigateToScreen} from '@plaatfm/core/utils/navigation';

type SidebarHeaderModel = {
    /** The switcher's face: the active app's name, or null when none matches. */
    title: string | null;
    /** The switcher's dropdown, in its two sections: Gio draws the separator. */
    apps: MenuItem[];
    appSettings: MenuItem[];
    /** Nautilus keeps the search toggle pressed while the entry is up. */
    search: {active: boolean};
    /** The one main menu, minus the apps -- those are the title's dropdown. */
    menu: MenuItem[];
    /** The notifications submenu, empty when there is nothing to show. */
    notifications: MenuItem[];
};

/** `icon` is the Lucide name the web uses; the shell maps it to a GTK one. */
type MenuItem = {id: string; label: string; icon?: string; checked?: boolean; badge?: number};

const FEEDBACK_URL = 'https://github.com/opencloud-eu/web/issues/new/choose';
const POLLING_INTERVAL = 30_000;

function post(model: SidebarHeaderModel) {
    (
        globalThis as {webkit?: {messageHandlers?: Record<string, {postMessage(m: string): void}>}}
    ).webkit?.messageHandlers?.plaatSidebarHeader?.postMessage(JSON.stringify(model));
}

/**
 * The sidebar pane's header bar for the GTK shell, which draws it as a real
 * Adwaita HeaderBar -- so this renders nothing and only publishes what the bar
 * should contain, taking back the id of whatever was activated. The same
 * bridge App#bridge already uses (linux/lib/plaat_fm/app.rb).
 */
export default function SidebarHeaderBar({appId}: {appId: string}) {
    const {appMenuItem: apps} = useExtensionPoint(APP_RUNTIME_HEADER_APP_MENU);
    const serverUrl = useServerUrl();
    const {notifications} = useNotifications(serverUrl);
    const {open: detailsOpen} = useSideBar();
    const {active: searching} = useSearchBar();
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

    const sections = appMenuSections(apps);
    const sortedApps = [...sections.apps, ...sections.settings];
    // By id, not href: an item's href is where it sends you, not a prefix of
    // everywhere it owns.
    const current = sortedApps.find((app) => app.id === `app.${appId}.menuItem`);

    const entry = (item: (typeof sortedApps)[number]): MenuItem => ({
        id: `app:${item.id}`,
        label: item.label(),
        icon: item.icon,
        checked: item === current,
    });

    const model: SidebarHeaderModel = {
        title: current?.label() ?? null,
        // By id, never by route: the press comes back here and the switch is an
        // in-page one. A route would have the shell load it into the WebView,
        // which reloads everything in it.
        apps: sections.apps.map(entry),
        appSettings: sections.settings.map(entry),
        search: {active: searching},
        menu: [
            {id: 'notifications', label: 'Notifications', icon: 'bell', badge: notifications.length || undefined},
            {id: 'details', label: 'Show Details Sidebar', icon: 'panel-left', checked: detailsOpen},
            {id: 'feedback', label: 'Send Feedback', icon: 'message-square'},
            ...(signedIn
                ? [
                      {id: 'preferences', label: 'Preferences', icon: 'settings'},
                      {id: 'logout', label: 'Log out', icon: 'log-out'},
                  ]
                : [{id: 'login', label: 'Log in', icon: 'log-in'}]),
        ],
        notifications: notifications.map((item) => ({
            id: `notif:${item.notification_id}`,
            label: item.subject || item.message || 'Notification',
        })),
    };

    // Serialised so the effect only fires when the bar actually changes.
    const wire = JSON.stringify(model);
    useEffect(() => post(JSON.parse(wire) as SidebarHeaderModel), [wire]);

    useEffect(() => {
        const invoke = (id: string) => {
            if (id.startsWith('app:')) {
                const item = sortedApps.find((app) => `app:${app.id}` === id);
                if (item?.onPress) return item.onPress();
                if (item?.url) return void Linking.openURL(item.url);
                if (item?.href) return navigateToPath(item.href);
                return;
            }

            if (id.startsWith('notif:')) {
                const item = notifications.find((n) => `notif:${n.notification_id}` === id);
                return void (item?.link && Linking.openURL(item.link));
            }

            const run: Record<string, () => void> = {
                'search:toggle': toggleSearch,
                details: toggleSideBar,
                feedback: () => void Linking.openURL(FEEDBACK_URL),
                preferences: () => navigateToAccount(),
                logout: () => void (serverUrl && logout(serverUrl, undefined)),
                login: () => navigateToScreen(Screens.SERVER),
            };

            run[id]?.();
        };

        (globalThis as {__plaatSidebarHeader?: {invoke(id: string): void}}).__plaatSidebarHeader = {
            invoke,
        };
        return () => {
            delete (globalThis as {__plaatSidebarHeader?: unknown}).__plaatSidebarHeader;
        };
    }, [sortedApps, notifications, serverUrl]);

    return null;
}
