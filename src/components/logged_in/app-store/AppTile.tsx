/** Port of web-app-app-store/src/components/AppTile.vue. */
import AppActions from '@/components/logged_in/app-store/AppActions';
import AppImageGallery from '@/components/logged_in/app-store/AppImageGallery';
import AppTags from '@/components/logged_in/app-store/AppTags';
import type {App, AppVersion} from '@/components/logged_in/app-store/types';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

export default function AppTile({
    app,
    onOpen,
    onTagPress,
    onDownload,
}: {
    app: App;
    onOpen: (app: App) => void;
    onTagPress?: (tag: string) => void;
    onDownload: (app: App, version?: AppVersion) => void;
}) {
    return (
        <GtkBox className='overflow-hidden border'>
            <GtkButton onPress={() => onOpen(app)}>
                <AppImageGallery app={app} />
            </GtkButton>
            <GtkBox className='p-4'>
                <GtkBox className='flex-row items-center'>
                    <GtkButton onPress={() => onOpen(app)} className='min-w-0 flex-1'>
                        <GtkLabel numberOfLines={1} className='my-2'>
                            {app.name}
                        </GtkLabel>
                    </GtkButton>
                    <GtkLabel className='ml-2 mt-1'>v{app.mostRecentVersion.version}</GtkLabel>
                </GtkBox>
                <GtkLabel className='my-2'>{app.subtitle}</GtkLabel>
                <AppTags app={app} onTagPress={onTagPress} />
                <GtkBox className='mt-4'>
                    <AppActions app={app} onDownload={onDownload} />
                </GtkBox>
            </GtkBox>
        </GtkBox>
    );
}
