import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useLocalSearchParams} from 'expo-router';
import type {IconName} from '@plaatfm/ui/GtkImage';
import {observeServerApps, type ServerApps} from '@plaatfm/core/queries/servers/apps';
import AppHost from '@/components/app-host/AppHost';
import {openRegularApp} from '@plaatfm/core/commands/remote/external-app';
import {useServerUrl} from '@plaatfm/core/context/server';
import GtkBox from '@plaatfm/ui/GtkBox';
import NotFound from '@/app/+not-found';

import type {Database} from '@nozbe/watermelondb';

function RegularAppScreen({serverApps}: {serverApps: ServerApps}) {
    const {appName, view} = useLocalSearchParams<{appName: string; view?: string}>();
    const app = serverApps.regularApps.find((regular) => regular.id === appName);
    const serverUrl = useServerUrl();

    // This route is the last segment nothing else claimed, so a name that is no
    // app is a missing page, not an app error.
    if (!app) {
        return <NotFound />;
    }

    const info = serverApps.manifests[app.id]?.appInfo;

    return (
        <GtkBox className='flex-1'>
            <AppHost
                kind='regular'
                appId={app.id}
                name={info?.name ?? app.id}
                open={() => openRegularApp(serverUrl, app)}
                view={view}
                allow={app.allow}
                icon={info?.icon as IconName}
            />
        </GtkBox>
    );
}

const enhanced = withObservables([], ({database}: {database: Database}) => ({
    serverApps: observeServerApps(database),
}));

export default withDatabase(enhanced(RegularAppScreen));
