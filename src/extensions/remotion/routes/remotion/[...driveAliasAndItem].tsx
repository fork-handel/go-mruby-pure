import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useLocalSearchParams} from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {fetchDrives} from '@/actions/remote/drive';
import {fetchResourcesByPath} from '@/actions/remote/resource';
import type {Space} from '@/api/domain';
import type {Resource} from '@/api/rest/webdav';
import AppWrapper from '@/components/logged_in/shell/AppWrapper';
import ViewerDetails from '@/components/logged_in/shell/ViewerDetails';
import {useServerUrl} from '@/context/server';
import type ResourceModel from '@/database/models/server/resource';
import RemotionEditor, {type RemotionEditorHandle} from '@/extensions/remotion/components/RemotionEditor';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import useDidMount from '@/hooks/useDidMount';
import {fetchFileContent, saveFileContent} from '@/actions/remote/file';
import {observeSpaces} from '@/queries/servers/drive';
import {observeResourcesByPath} from '@/queries/servers/resource';
import {Screens} from '@/constants';
import {openDialogRoute} from '@/store/dialogs_store';
import {resolveDriveAlias} from '@/utils/drive_alias';
import {closeEditor} from '@/utils/navigation';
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

const RemotionForDrive = withDatabase(enhanceResource(RemotionForDriveInner));

const enhance = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
}));

function RemotionRoute({drives}: RouteProps) {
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
        <RemotionForDrive
            driveId={drive.id}
            driveAlias={(drive as Space & {driveAlias?: string}).driveAlias}
            path={path}
        />
    );
}

function RemotionForDriveInner({driveId, driveAlias, path, resourceModels}: ResourceProps) {
    const serverUrl = useServerUrl();
    const [loading, setLoading] = useState(!resourceModels.length);
    const [error, setError] = useState<unknown>();
    const [content, setContent] = useState<string | undefined>();
    const [contentLoading, setContentLoading] = useState(false);
    const [contentError, setContentError] = useState<unknown>();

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

    const loadContent = useCallback(async () => {
        if (!serverUrl || !self) {
            return;
        }
        setContentLoading(true);
        setContentError(undefined);
        try {
            const {content: next, error} = await fetchFileContent(serverUrl, driveId, path);
            if (error) throw error;
            setContent(next ?? '');
        } catch (e) {
            setContentError(e);
        } finally {
            setContentLoading(false);
        }
    }, [driveId, path, self?.id, serverUrl]);

    useEffect(() => {
        if (self) {
            void loadContent();
        }
    }, [loadContent, self?.id]);

    const failure = error ?? contentError;
    const loadingError = failure
        ? {message: (failure as Error).message}
        : !loading && !self
            ? {message: 'File not found'}
            : null;

    const isReadOnly = self ? !self.permissions.includes('W') : true;
    const editorRef = useRef<RemotionEditorHandle>(null);
    const [dirty, setDirty] = useState(false);

    async function onSave(next: string) {
        if (!serverUrl) {
            return;
        }
        const {error} = await saveFileContent(serverUrl, driveId, path, next, self?.mime ?? 'application/json', {etag: self?.etag});
        if (error) throw error;
        await fetchResourcesByPath(serverUrl, driveId, path);
        await loadContent();
    }

    function close() {
        closeEditor(driveAlias, path);
    }

    async function requestClose() {
        if (!dirty) {
            close();
            return;
        }
        const choice = await openDialogRoute<string>(Screens.UNSAVED_CHANGES);
        if (choice === 'save') {
            await editorRef.current?.save();
            close();
        } else if (choice === 'discard') {
            close();
        }
    }

    return (
        <AppWrapper
            isLoading={loading || contentLoading}
            loadingError={loadingError}
            resource={self}
            subtitle={self ? formatSize(self.size) : undefined}
            onClose={requestClose}
            details={self ? <ViewerDetails resource={self} driveId={driveId}/> : null}
        >
            {self && content !== undefined ? (
                <RemotionEditor
                    ref={editorRef}
                    initialContent={content}
                    isReadOnly={isReadOnly}
                    onSave={onSave}
                    onDirtyChange={setDirty}
                />
            ) : null}
        </AppWrapper>
    );
}

export default withDatabase(enhance(RemotionRoute));
