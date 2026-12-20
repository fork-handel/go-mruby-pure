import {useLocalSearchParams} from 'expo-router';
import AdwSpinner from '@/components/adw/AdwSpinner';
import type {IconName} from '@/components/adw/GtkImage';
import {iframeAppFor} from '@/store/iframe_apps_store';
import {useIframeApps} from '@/hooks/iframe_apps';
import {useApps} from '@/hooks/apps';
import IframeApp from '@/extension-system/external-iframe/components/IframeApp';
import {useIframeAppUrl} from '@/extension-system/external-iframe/queries/useIframeAppUrl';
import GtkBox from '@/components/adw/GtkBox';
import NotFound from '@/app/+not-found';
import OcmLink from '@/app/o/[token]/[...driveAliasAndItem]';
import PublicLink from '@/app/s/[token]/[...driveAliasAndItem]';

export default function IframeAppScreen() {
    const {iframeApp, view} = useLocalSearchParams<{iframeApp: string; view?: string}>();

    // ExtensionProvider blocks the tree until the list has arrived, so an empty
    // match here is a real miss rather than a race. Subscribed anyway, because
    // an app dropped for a bad config changes the list after boot.
    useIframeApps();
    const {apps} = useApps();
    const app = iframeAppFor(iframeApp);
    const opened = useIframeAppUrl(app);

    // `/s/<token>` and `/o/<token>` (exactly two segments) land here rather
    // than on their own top-level routes: expo-router's sortRoutes ranks this
    // non-deep two-dynamic-segment pattern ahead of their deep catch-alls.
    // They render signed out by design, so delegate instead of 404ing.
    if (iframeApp === 's' && view) {
        return <PublicLink token={view} />;
    }
    if (iframeApp === 'o' && view) {
        return <OcmLink />;
    }

    // This route is the last segment nothing else claimed, so a name that is no
    // app is a missing page, not an app error -- which is what hid the extension
    // routes failing to mount as "No such app: files".
    if (!app) {
        return <NotFound />;
    }

    // The url carries the token that opens the app, so there is nothing to load
    // until the api has minted one.
    if (!opened) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }

    return (
        <GtkBox className='flex-1'>
            <IframeApp
                appId={app.id}
                name={apps[app.id]?.name ?? app.id}
                url={opened.url}
                accessToken={opened.accessToken}
                expiresAt={opened.expiresAt}
                view={view}
                allow={app.allow}
                icon={apps[app.id]?.icon as IconName}
            />
        </GtkBox>
    );
}
