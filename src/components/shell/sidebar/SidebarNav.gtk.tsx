import {useEffect, useRef} from 'react';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';

import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import {fetchMe} from '@plaatfm/core/commands/remote/user';
import type {Space} from '@plaatfm/core/client/domain';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import {useNavItems} from '@/components/shell/sidebar/useNavItems';
import {useServerUrl} from '@plaatfm/core/context/server';
import {APP_SIDEBAR_NAV_BOTTOM, APP_SIDEBAR_NAV_MAIN} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {flatten, type FlatNode} from '@/lib/external-app/flatten';
import {useModels} from '@/lib/external-app/models';
import useDidMount from '@plaatfm/ui/useDidMount';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';
import {observeCurrentUser} from '@plaatfm/core/queries/servers/user';
import {navigateToAccount, navigateToPath} from '@plaatfm/core/utils/navigation';

import type UserModel from '@plaatfm/core/database/models/server/user';
import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};

/** `icon` is the Lucide name the web uses; the shell maps it to a GTK one. */
type NavItem = {id: string; label: string; icon?: string; checked?: boolean};

type SidebarModel = {
    /** The app's places. */
    items: NavItem[];
    /** The two slots the web build fills with CustomComponentTarget. */
    main: FlatNode[];
    bottom: FlatNode[];
    /** The account row, null until the user is loaded. */
    account: {name: string} | null;
    /** The personal drive's quota, null when it reports none. */
    quota: {fraction: number; label: string} | null;
};

type Props = {
    appId: string;
    drives: Space[];
    me?: UserModel;
};

function post(model: SidebarModel) {
    (
        globalThis as {webkit?: {messageHandlers?: Record<string, {postMessage(m: string): void}>}}
    ).webkit?.messageHandlers?.plaatSidebar?.postMessage(JSON.stringify(model));
}

/**
 * The sidebar pane for the GTK shell, which draws it as a real Adwaita
 * sidebar -- so this renders nothing and only publishes what the pane should
 * contain, taking back the id of whatever was activated. The same bridge
 * App#bridge already uses (linux/lib/plaat_fm/app.rb).
 */
function SidebarNav({appId, drives, me}: Props) {
    const navItems = useNavItems(appId);
    const serverUrl = useServerUrl();
    const {customComponent: mainSlot} = useExtensionPoint(APP_SIDEBAR_NAV_MAIN);
    const {customComponent: bottomSlot} = useExtensionPoint(APP_SIDEBAR_NAV_BOTTOM);

    useDidMount(() => {
        void fetchDrives(serverUrl);
        void fetchMe(serverUrl);
    });

    // What the web build renders through CustomComponentTarget. A component
    // cannot cross the bridge, so the node behind it travels resolved and the
    // shell builds real widgets from it.
    const data = useModels();
    const main = flatten(mainSlot, data);
    const bottom = flatten(bottomSlot, data);

    // The shell sends back the id a node carried; the closure it names is this
    // side's -- a write into host state, or an activate to the app that sent it.
    const handlers = useRef(new Map<string, (value?: unknown) => void>());
    handlers.current = new Map([...main.handlers, ...bottom.handlers]);

    const personal = drives.find((drive) => drive.driveType === 'personal');
    const total = personal?.quota?.total ?? 0;
    const used = personal?.quota?.used ?? 0;
    const name = me?.displayName ?? '';

    const model: SidebarModel = {
        // The extension's own id: the press comes back here, and what it means is
        // the item's business. Publishing a route instead had the shell load it
        // into the WebView, which reloaded the whole page and every regular app
        // with it.
        items: navItems.map((item) => ({
            id: `item:${item.id}`,
            label: item.name,
            icon: item.icon,
            checked: item.active,
        })),
        main: main.nodes,
        bottom: bottom.nodes,
        account: name ? {name} : null,
        quota: total ? {fraction: used / total, label: `${formatSize(used)} of ${formatSize(total)} used`} : null,
    };

    // Serialised so the effect only fires when the pane actually changes.
    const wire = JSON.stringify(model);
    useEffect(() => post(JSON.parse(wire) as SidebarModel), [wire]);

    useEffect(() => {
        const invoke = (id: string, value?: unknown) => {
            // A node's own handler: the filter entry's text, or a row's activate.
            if (handlers.current.has(id)) return handlers.current.get(id)?.(value);
            if (id === 'account') return void navigateToAccount();

            // A regular app's entry carries its own press (RegularApp binds it to the
            // app's activate), so it never becomes a route here.
            const item = navItems.find((candidate) => `item:${candidate.id}` === id);
            if (!item) return;
            if (item.onPress) return item.onPress();
            navigateToPath(item.href);
        };

        (globalThis as {__plaatSidebar?: {invoke(id: string, value?: unknown): void}}).__plaatSidebar = {invoke};
        return () => {
            delete (globalThis as {__plaatSidebar?: unknown}).__plaatSidebar;
        };
    }, [navItems]);

    return null;
}

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
    me: observeCurrentUser(database),
}));

export default withDatabase(enhanced(SidebarNav));
