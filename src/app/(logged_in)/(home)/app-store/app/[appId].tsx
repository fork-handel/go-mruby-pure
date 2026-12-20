import {Link, useLocalSearchParams} from 'expo-router';
import {Linking} from 'react-native';
import GtkScrolledWindow from '@/components/adw/GtkScrolledWindow';
import AppAuthors from '@/components/logged_in/app-store/AppAuthors';
import AppContextualHelper from '@/components/logged_in/app-store/AppContextualHelper';
import AppImageGallery from '@/components/logged_in/app-store/AppImageGallery';
import AppResources from '@/components/logged_in/app-store/AppResources';
import AppTags from '@/components/logged_in/app-store/AppTags';
import AppVersions from '@/components/logged_in/app-store/AppVersions';
import type {App, AppVersion} from '@/components/logged_in/app-store/types';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import {loadAppStore} from '@/actions/remote/app_store';
import {useAppById} from '@/hooks/app_store';
import useDidMount from '@/hooks/useDidMount';
import {navigateToAppStore} from '@/utils/navigation';

/**
 * Port of web-app-app-store/src/views/AppDetails.vue.
 *
 * There is no per-app fetch: the web version looks the app up in the already
 * loaded apps store, and so does this one (`useAppById`). The mount fetch
 * covers a direct link to a details URL, where the list screen never ran.
 * `app.description` is markdown, rendered here as plain text since the
 * TextEditorContent viewer isn't ported.
 */
export default function AppDetails() {
    const {appId} = useLocalSearchParams<{appId: string}>();
    const app = useAppById(appId);

    useDidMount(() => {
        void loadAppStore();
    });

    function downloadApp(target: App, version?: AppVersion) {
        const url = (version ?? target.mostRecentVersion).url;
        if (url) void Linking.openURL(url);
    }

    if (!app) {
        return (
            <GtkBox className='flex-1 items-center justify-center p-8'>
                <GtkLabel className=''>App &quot;{appId}&quot; not found</GtkLabel>
                <Link href='/app-store' className='mt-2'>
                    Back to list
                </Link>
            </GtkBox>
        );
    }

    return (
        <GtkScrolledWindow className='mx-auto w-full max-w-2xl'>
            <Link href='/app-store' className='flex-row items-center gap-1 p-2'>
                {'< Back to list'}
            </Link>

            <AppImageGallery app={app} showPagination />

            <GtkBox className='gap-3 p-4'>
                <GtkBox className='flex-row items-center'>
                    <GtkLabel className='my-2 flex-1'>{app.name}</GtkLabel>
                    <GtkLabel className='ml-2 mt-1'>v{app.mostRecentVersion.version}</GtkLabel>
                </GtkBox>
                <GtkLabel className=''>{app.subtitle}</GtkLabel>

                {app.description ? (
                    <GtkBox>
                        <GtkLabel className='mb-1'>Details</GtkLabel>
                        <GtkLabel className=''>{app.description}</GtkLabel>
                    </GtkBox>
                ) : null}

                {app.tags.length ? (
                    <GtkBox>
                        <GtkLabel className='mb-1'>Tags</GtkLabel>
                        <AppTags app={app} onTagPress={(tag) => navigateToAppStore(tag)} />
                    </GtkBox>
                ) : null}

                {app.authors.length ? (
                    <GtkBox>
                        <GtkLabel className='mb-1'>Author</GtkLabel>
                        <AppAuthors app={app} />
                    </GtkBox>
                ) : null}

                {app.resources.length ? (
                    <GtkBox>
                        <GtkLabel className='mb-1'>Resources</GtkLabel>
                        <AppResources app={app} />
                    </GtkBox>
                ) : null}

                {app.versions.length ? (
                    <GtkBox>
                        <GtkBox className='mb-1 flex-row items-center gap-2'>
                            <GtkLabel className=''>Releases</GtkLabel>
                            <AppContextualHelper />
                        </GtkBox>
                        <AppVersions app={app} onDownload={downloadApp} />
                    </GtkBox>
                ) : null}
            </GtkBox>
        </GtkScrolledWindow>
    );
}
