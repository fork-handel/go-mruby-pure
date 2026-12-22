import {APP_RUNTIME_HEADER_APP_MENU} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {Linking} from 'react-native';
import {usePathname} from 'expo-router';
import Drop from '@plaatfm/ui/Drop';
import GtkSeparator from '@plaatfm/ui/GtkSeparator';
import {appMenuSections} from '@/components/shell/topbar/appMenuSections';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {navigateToPath} from '@plaatfm/core/utils/navigation';

/** Port of ApplicationsMenu.vue: the app-switcher grid behind the burger icon. */
export default function ApplicationsMenu() {
    const {appMenuItem: items} = useExtensionPoint(APP_RUNTIME_HEADER_APP_MENU);
    const pathname = usePathname();

    if (!items.length) return null;

    const {apps, settings} = appMenuSections(items);

    return (
        <Drop label='Applications' toggle={<GtkImage name='menu' className='' />}>
            {(close) => {
                const entry = (item: (typeof apps)[number]) => {
                    const active = !!item.href && pathname.startsWith(item.href);
                    return (
                        <GtkButton
                            key={item.id}
                            testID={item.label()}
                            accessibilityLabel={item.label()}
                            accessibilityRole='button'
                            className={`flex-row items-center gap-3 px-4 py-3 ${active ? '' : ''}`}
                            onPress={() => {
                                close();
                                if (item.onPress) return item.onPress();
                                if (item.url) return void Linking.openURL(item.url);
                                if (item.href) navigateToPath(item.href);
                            }}
                        >
                            <GtkBox
                                className='h-8 w-8 items-center justify-center'
                                style={{backgroundColor: item.color ?? '#e5e7eb'}}
                            >
                                <GtkLabel className=''>{item.label().slice(0, 1).toUpperCase()}</GtkLabel>
                            </GtkBox>
                            <GtkLabel className={`text-sm ${active ? '' : ''}`}>{item.label()}</GtkLabel>
                        </GtkButton>
                    );
                };

                return (
                    <>
                        {apps.map(entry)}
                        {settings.length ? <GtkSeparator className='my-1' /> : null}
                        {settings.map(entry)}
                    </>
                );
            }}
        </Drop>
    );
}
