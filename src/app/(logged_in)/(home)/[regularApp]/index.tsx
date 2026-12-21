import {useLocalSearchParams} from 'expo-router';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import type {IconName} from '@plaatfm/ui/GtkImage';
import {regularAppFor} from '@plaatfm/extension-system/external-apps/regularApps_store';
import {useRegularApps} from '@plaatfm/extension-system/external-apps/useRegularApps';
import {useApps} from '@/hooks/apps';
import ExternalApp from '@plaatfm/extension-system/external-apps/components/ExternalApp';
import {useRegularAppUrl} from '@plaatfm/extension-system/external-apps/queries/useRegularAppUrl';
import GtkBox from '@plaatfm/ui/GtkBox';
import NotFound from '@/app/+not-found';
import OcmLink from '@/app/o/[token]/[...driveAliasAndItem]';
import PublicLink from '@/app/s/[token]/[...driveAliasAndItem]';

export default function RegularAppScreen() {
    const {regularApp, view} = useLocalSearchParams<{regularApp: string; view?: string}>();

    // ExtensionProvider blocks the tree until the list has arrived, so an empty
    // match here is a real miss rather than a race. Subscribed anyway, because
    // an app dropped for a bad config changes the list after boot.
    useRegularApps();
    const {apps} = useApps();
    const app = regularAppFor(regularApp);
    const opened = useRegularAppUrl(app);

    // `/s/<token>` and `/o/<token>` (exactly two segments) land here rather
    // than on their own top-level routes: expo-router's sortRoutes ranks this
    // non-deep two-dynamic-segment pattern ahead of their deep catch-alls.
    // They render signed out by design, so delegate instead of 404ing.
    if (regularApp === 's' && view) {
        return <PublicLink token={view} />;
    }
    if (regularApp === 'o' && view) {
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
            <ExternalApp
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
