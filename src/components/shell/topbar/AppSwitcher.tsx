import {APP_RUNTIME_HEADER_APP_MENU} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import type {AppMenuItemExtension} from '@plaatfm/extension-system/extension-types';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {observeServerApps, type ServerApps} from '@plaatfm/core/queries/servers/apps';
import type {IconName} from '@plaatfm/ui/GtkImage';
import {Linking} from 'react-native';
import type {Database} from '@nozbe/watermelondb';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkMenuButton from '@plaatfm/ui/GtkMenuButton';
import GtkModelButton from '@plaatfm/ui/GtkModelButton';
import GtkPopoverMenu from '@plaatfm/ui/GtkPopoverMenu';
import GtkSeparator from '@plaatfm/ui/GtkSeparator';
import {appMenuSections} from '@/components/shell/topbar/appMenuSections';
import {useAnchor} from '@plaatfm/ui/Popover';
import {navigateToPath} from '@plaatfm/core/utils/navigation';

/**
 * The app's name is the switcher: the title doubles as the button that opens
 * the app list, so the bar needs no separate control for it -- the shape the
 * GTK shell already uses (linux/lib/plaat_fm/app.rb's `app_button`), a
 * label and a chevron with no leading icon.
 *
 * The current app is found by id rather than by href: an item's href is where
 * it sends you ("/files/spaces/personal"), not a prefix of everywhere it owns,
 * so matching on it loses the app on any other of its routes. Internal apps
 * announce themselves through the app-menu point and external regular apps
 * come from their store below; both are normalised to `app.<id>.menuItem`
 * here, in the shell that renders them, so the id is the key.
 *
 * With no match there is no title. The label is always one of the options, so
 * a window showing something unlisted shows nothing instead.
 */
/** Not ready to be reachable yet; the server still lists them. */
const HIDDEN_REGULAR_APPS = ['mail', 'matrix', 'operaton'];

function AppSwitcherView({appId, serverApps}: {appId: string; serverApps: ServerApps}) {
    const menu = useAnchor();
    const {appMenuItem: apps} = useExtensionPoint(APP_RUNTIME_HEADER_APP_MENU);
    const regularApps = serverApps.regularApps;

    const regularItems: AppMenuItemExtension[] = regularApps
        .filter((app) => !HIDDEN_REGULAR_APPS.includes(app.id))
        .map((app) => {
            const info = serverApps.manifests[app.id]?.appInfo;
            return {
                id: `app.${app.id}.menuItem`,
                type: 'appMenuItem',
                extensionPointIds: [APP_RUNTIME_HEADER_APP_MENU],
                label: () => info?.name ?? app.id,
                icon: info?.icon as IconName | undefined,
                color: info?.color,
                href: `/a/${app.id}`,
            };
        });

    const sections = appMenuSections([...apps, ...regularItems]);
    const current = [...sections.apps, ...sections.settings].find((app) => app.id === `app.${appId}.menuItem`);

    if (!current) return null;

    const entry = (app: (typeof sections.apps)[number]) => (
        <GtkModelButton
            key={app.id}
            testID={app.label()}
            label={app.label()}
            checked={app === current}
            onPress={() => {
                menu.close();
                if (app.onPress) return app.onPress();
                if (app.url) return void Linking.openURL(app.url);
                if (app.href) navigateToPath(app.href);
            }}
        />
    );

    return (
        <>
            <GtkBox ref={menu.ref} collapsable={false} className='min-w-0 flex-1'>
                <GtkMenuButton
                    icon={null}
                    label={current.label()}
                    testID='Switch app'
                    open={!!menu.anchor}
                    accessibilityLabel='Switch app'
                    onPress={menu.open}
                    className='w-full justify-start'
                />
            </GtkBox>

            <GtkPopoverMenu anchor={menu.anchor} onClose={menu.close}>
                {sections.apps.map(entry)}
                {sections.settings.length ? <GtkSeparator className='my-1' /> : null}
                {sections.settings.map(entry)}
            </GtkPopoverMenu>
        </>
    );
}

const enhanced = withObservables([], ({database}: {database: Database}) => ({
    serverApps: observeServerApps(database),
}));

export default withDatabase(enhanced(AppSwitcherView));
