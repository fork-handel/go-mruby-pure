import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useLocalSearchParams} from 'expo-router';
import {useCallback, useState} from 'react';

import {fetchDrives} from '@/actions/remote/drive';
import {fetchResourcesByPath} from '@/actions/remote/resource';
import type {Space} from '@/api/domain';
import AppWrapper from '@/components/logged_in/shell/AppWrapper';
import ViewerDetails from '@/components/logged_in/shell/ViewerDetails';
import {useServerUrl} from '@/context/server';
import type ResourceModel from '@/database/models/server/resource';
import WopiFrame from '@/extension-system/external-wopi/components/WopiFrame';
import {useAppOpen} from '@/extension-system/external-wopi/queries/useAppOpen';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import useDidMount from '@/hooks/useDidMount';
import {observeSpaces} from '@/queries/servers/drive';
import {observeResourcesByPath} from '@/queries/servers/resource';
import {resolveDriveAlias} from '@/utils/drive_alias';
import {folderHref} from '@/utils/navigation';
import {resourceModelToResource} from '@/utils/resources';

import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};
type RouteProps = {
    drives: Space[];
    provider: string;
};
type ResourceProps = {
    driveId: string;
    driveAlias?: string;
    path: string;
    provider: string;
    resourceModels: ResourceModel[];
};

const enhanceResource = withObservables(['driveId', 'path'], ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
    resourceModels: observeResourcesByPath(database, driveId, path),
}));

const WopiAppForDrive = withDatabase(enhanceResource(WopiAppForDriveInner));

const enhance = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
}));

function WopiAppRoute({drives, provider}: RouteProps) {
    const params = useLocalSearchParams<{driveAliasAndItem?: string | string[]}>();
    const segments = ([] as string[]).concat(params.driveAliasAndItem ?? []);
    const serverUrl = useServerUrl();
    const [drivesLoading, setDrivesLoading] = useState(!drives.length);
    const [drivesError, setDrivesError] = useState<unknown>();

    useDidMount(() => {
        fetchDrives(serverUrl).then((result) => {
            if ('error' in result) {
                setDrivesError(result.error);
            }
        }).finally(() => setDrivesLoading(false));
    });

    const {drive, path} = resolveDriveAlias(drives, segments);

    if (drivesError && !drive) {
        return (
            <AppWrapper isLoading={false} loadingError={{message: (drivesError as Error).message}}>
                {null}
            </AppWrapper>
        );
    }

    if (!drive) {
        return (
            <AppWrapper
                isLoading={drivesLoading}
                loadingError={!drivesLoading ? {message: 'File not found'} : null}
            >
                {null}
            </AppWrapper>
        );
    }

    return (
        <WopiAppForDrive
            driveId={drive.id}
            driveAlias={(drive as Space & {driveAlias?: string}).driveAlias}
            path={path}
            provider={provider}
        />
    );
}

function WopiAppForDriveInner({driveId, driveAlias, path, provider, resourceModels}: ResourceProps) {
    const serverUrl = useServerUrl();
    const [loading, setLoading] = useState(!resourceModels.length);
    const [error, setError] = useState<unknown>();

    const load = useCallback(() => {
        return fetchResourcesByPath(serverUrl, driveId, path).then((result) => {
            if ('error' in result) {
                setError(result.error);
            }
        });
    }, [driveId, path, serverUrl]);

    useDidMount(() => {
        load().finally(() => setLoading(false));
    });

    const self = resourceModels[0] ? resourceModelToResource(resourceModels[0]) : undefined;
    const opened = useAppOpen(provider, self?.id);

    const failure = error;
    const loadingError = failure
        ? {message: (failure as Error).message}
        : !loading && !self
            ? {message: 'File not found'}
            : null;

    return (
        <AppWrapper
            isLoading={loading && !self}
            loadingError={loadingError}
            resource={self}
            closeHref={folderHref(driveAlias, path)}
            subtitle={self ? formatSize(self.size) : undefined}
            details={self && driveId ? <ViewerDetails resource={self} driveId={driveId} /> : null}
        >
            {self ? (
                <WopiFrame
                    appName={provider}
                    resource={self}
                    isLoading={opened.isPending}
                    opened={opened.data}
                    error={opened.error ? (opened.error as Error).message : null}
                />
            ) : null}
        </AppWrapper>
    );
}

const EnhancedWopiAppRoute = withDatabase(enhance(WopiAppRoute));

/**
 * Ported from web-app-external/src/App.vue — the WOPI editor screen
 * (Collabora behind the provider `/app/list` calls "Office", and whatever
 * other provider a server runs). `provider` is that provider name; drive and
 * path resolve the same way files/spaces/[...driveAliasAndItem].tsx does,
 * then the file id goes to `/app/open` for a session.
 */
export default function WopiApp({provider}: {provider: string}) {
    return <EnhancedWopiAppRoute provider={provider}/>;
}
