import {useEffect, useState} from 'react';
import {Linking} from 'react-native';
import GtkScrolledWindow from '@/components/adw/GtkScrolledWindow';
import GtkEntry from '@/components/adw/GtkEntry';
import AppContextualHelper from '@/components/logged_in/app-store/AppContextualHelper';
import AppTile from '@/components/logged_in/app-store/AppTile';
import type {App, AppVersion} from '@/components/logged_in/app-store/types';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import AdwSpinner from '@/components/adw/AdwSpinner';
import {loadAppStore} from '@/actions/remote/app_store';
import {useAppStoreApps, useAppStoreLoaded} from '@/hooks/app_store';
import useDidMount from '@/hooks/useDidMount';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateToAppStoreApp, updateParams} from '@/utils/navigation';

/**
 * Port of web-app-app-store/src/views/AppList.vue.
 *
 * The catalogue comes from the repository indexes fetched by
 * `loadAppStore` (src/actions/remote/app_store.ts); this screen only
 * observes the store and triggers the fetch on mount. The search term lives
 * in the `filter` route param, as it does in the web app, so a tag press on
 * the details screen lands here with the filter applied.
 */
export default function AppList() {
    const {filter} = usePropsFromParams<{filter?: string}>();
    const apps = useAppStoreApps();
    const loaded = useAppStoreLoaded();
    const [filterTerm, setFilterTerm] = useState(filter ?? '');

    useEffect(() => {
        setFilterTerm(filter ?? '');
    }, [filter]);

    useDidMount(() => {
        void loadAppStore();
    });

    const filteredApps = apps.filter((app) =>
        [app.name, app.subtitle, ...app.tags].some((field) => field.toLowerCase().includes(filterTerm.toLowerCase())),
    );

    function filterApps(term: string) {
        setFilterTerm(term);
        updateParams({filter: term});
    }

    function openApp(app: App) {
        navigateToAppStoreApp(app.id);
    }

    function downloadApp(app: App, version?: AppVersion) {
        const url = (version ?? app.mostRecentVersion).url;
        if (url) void Linking.openURL(url);
    }

    return (
        <GtkScrolledWindow className='flex-1'>
            <GtkBox className='mb-4 flex-row items-center gap-2'>
                <GtkLabel className=''>App Store</GtkLabel>
                <AppContextualHelper />
            </GtkBox>

            <GtkEntry
                value={filterTerm}
                onChangeText={filterApps}
                placeholder='Search for apps'
                className='mb-4 border px-3 py-2'
            />

            {!loaded && apps.length === 0 ? (
                <GtkBox className='items-center justify-center p-8'>
                    <AdwSpinner />
                </GtkBox>
            ) : filteredApps.length === 0 ? (
                <GtkBox className='items-center justify-center p-8'>
                    <GtkLabel className=''>No apps found matching your search</GtkLabel>
                </GtkBox>
            ) : (
                <GtkBox className='flex-row flex-wrap gap-4'>
                    {filteredApps.map((app) => (
                        <GtkBox key={`app-${app.repository.name}-${app.id}`} className='w-[300px]'>
                            <AppTile app={app} onOpen={openApp} onTagPress={filterApps} onDownload={downloadApp} />
                        </GtkBox>
                    ))}
                </GtkBox>
            )}
        </GtkScrolledWindow>
    );
}
