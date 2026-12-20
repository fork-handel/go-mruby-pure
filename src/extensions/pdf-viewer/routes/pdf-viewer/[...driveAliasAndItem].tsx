import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useLocalSearchParams} from 'expo-router';
import {useCallback, useState} from 'react';
import {Linking} from 'react-native';
import {of as of$} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import {fetchDrives} from '@/actions/remote/drive';
import {fetchResourcesByPath} from '@/actions/remote/resource';
import type {Space} from '@/api/domain';
import type {Resource} from '@/api/rest/webdav';
import AppWrapper from '@/components/logged_in/shell/AppWrapper';
import ViewerDetails from '@/components/logged_in/shell/ViewerDetails';
import {useServerUrl} from '@/context/server';
import type ResourceModel from '@/database/models/server/resource';
import PdfViewerComponent from '@/extensions/pdf-viewer/components/PdfViewer';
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
};
type ResourceProps = {
    driveId: string;
    driveAlias?: string;
    path: string;
    resourceModels: ResourceModel[];
};

const enhanceResource = withObservables(['driveId', 'path'], ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
    resourceModels: observeResourcesByPath(database, driveId, path),
}));

const PdfViewerForDrive = withDatabase(enhanceResource(PdfViewerForDriveInner));

const enhance = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
}));

function PdfViewerRoute({drives}: RouteProps) {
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
        <PdfViewerForDrive
            driveId={drive.id}
            driveAlias={(drive as Space & {driveAlias?: string}).driveAlias}
            path={path}
        />
    );
}

function PdfViewerForDriveInner({driveId, driveAlias, path, resourceModels}: ResourceProps) {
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
            details={self ? <ViewerDetails resource={self} driveId={driveId}/> : null}
        >
            {self ? (
                <PdfViewerComponent
                    driveId={driveId}
                    resource={self}
                    // Linking.openURL drops the auth headers webdav.source() returns;
                    // fine for a public/link-shared file, not for an authenticated one.
                    // A real "Open" needs react-native-pdf (or downloading the bytes
                    // via webdav.get + a native share sheet) once that dep is approved.
                    onOpen={({uri}) => Linking.openURL(uri)}
                />
            ) : null}
        </AppWrapper>
    );
}

export default withDatabase(enhance(PdfViewerRoute));
