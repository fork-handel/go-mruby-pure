/** Port of web-app-app-store/src/components/AppVersions.vue. */
import {FlashList} from '@shopify/flash-list';
import AppActions from '@/components/logged_in/app-store/AppActions';
import type {App, AppVersion} from '@/components/logged_in/app-store/types';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

function isValidUrl(url: string) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

export default function AppVersions({
    app,
    onDownload,
}: {
    app: App;
    onDownload: (app: App, version?: AppVersion) => void;
}) {
    const versions = app.versions.filter((version) => version.version && version.url && isValidUrl(version.url));

    return (
        <FlashList
            data={versions}
            keyExtractor={(item) => item.version}
            renderItem={({item}) => (
                <GtkBox className='flex-row items-center justify-between border-b py-2'>
                    <GtkBox className='flex-1 flex-row items-center gap-2'>
                        <GtkLabel className=''>v{item.version}</GtkLabel>
                        {item.version === app.mostRecentVersion.version ? (
                            <GtkBox className='px-1.5 py-0.5'>
                                <GtkLabel className=''>most recent</GtkLabel>
                            </GtkBox>
                        ) : null}
                        <GtkLabel className=''>{item.minOpenCloud ? `v${item.minOpenCloud}` : '-'}</GtkLabel>
                    </GtkBox>
                    <AppActions app={app} version={item} onDownload={onDownload} />
                </GtkBox>
            )}
        />
    );
}
