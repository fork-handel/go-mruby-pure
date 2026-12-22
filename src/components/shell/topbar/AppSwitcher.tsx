import {APP_RUNTIME_HEADER_APP_MENU} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {Linking} from 'react-native';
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
 * so matching on it loses the app on any other of its routes. Every app,
 * internal or regular, announces itself through the app-menu point with an
 * extension whose id is `app.<id>.menuItem` -- a regular app declares it in its
 * own public config -- so the id is the key. The server's lists play no part.
 *
 * With no match there is no title. The label is always one of the options, so
 * a window showing something unlisted shows nothing instead.
 */
export default function AppSwitcher({appId}: {appId: string}) {
    const menu = useAnchor();
    const {appMenuItem: apps} = useExtensionPoint(APP_RUNTIME_HEADER_APP_MENU);

    const sections = appMenuSections(apps);
    const current = [...sections.apps, ...sections.settings].find((app) => app.id === `app.${appId}.menuItem`);

    if (!current) return null;

    const entry = (app: (typeof sections.apps)[number]) => (
        <GtkModelButton
            key={app.id}
            testID={app.label()}
            label={app.label()}
            icon={app.icon}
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
