import {useExtensionPoint, APP_RUNTIME_HEADER_APP_MENU} from '@/extension-system/extension-points';
import {Linking} from 'react-native';
import GtkBox from '@/components/adw/GtkBox';
import GtkMenuButton from '@/components/adw/GtkMenuButton';
import GtkModelButton from '@/components/adw/GtkModelButton';
import GtkPopoverMenu from '@/components/adw/GtkPopoverMenu';
import GtkSeparator from '@/components/adw/GtkSeparator';
import {appMenuSections} from '@/components/logged_in/shell/topbar/appMenuSections';
import {useAnchor} from '@/components/Popover';
import {navigateToPath} from '@/utils/navigation';

/**
 * The app's name is the switcher: the title doubles as the button that opens
 * the app list, so the bar needs no separate control for it -- the shape the
 * GTK shell already uses (linux/lib/plaat_fm/app.rb's `app_button`), a
 * label and a chevron with no leading icon.
 *
 * The current app is found by id rather than by href: an item's href is where
 * it sends you ("/files/spaces/personal"), not a prefix of everywhere it owns,
 * so matching on it loses the app on any other of its routes. Both the static
 * and the framed apps register as `app.<id>.menuItem`, so the id is the key.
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
