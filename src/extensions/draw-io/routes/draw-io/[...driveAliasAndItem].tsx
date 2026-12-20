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
import DrawioEditor from '@/extensions/draw-io/components/DrawioEditor';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import useDidMount from '@/hooks/useDidMount';
import {copyResource} from '@/actions/remote/resource';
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
type RouteProps = {drives: Space[]};
type ResourceProps = {
    driveId: string;
    driveAlias?: string;
    path: string;
    resourceModels: ResourceModel[];
};

const enhanceResource = withObservables(['driveId', 'path'], ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
    resourceModels: observeResourcesByPath(database, driveId, path),
}));
const DrawIoForDrive = withDatabase(enhanceResource(DrawIoForDriveInner));
const enhance = withObservables([], ({database}: WithDatabaseArgs) => ({drives: observeSpaces(database)}));

function DrawIoRoute({drives}: RouteProps) {
    const params = useLocalSearchParams<{driveAliasAndItem?: string | string[]}>();
    const segments = ([] as string[]).concat(params.driveAliasAndItem ?? []);
    const serverUrl = useServerUrl();
    const [drivesLoading, setDrivesLoading] = useState(!drives.length);
    const [drivesError, setDrivesError] = useState<unknown>();
    useDidMount(() => {
        fetchDrives(serverUrl).then((result) => {
            if ('error' in result) {setDrivesError(result.error);}
        }).finally(() => setDrivesLoading(false));
    });
    const {drive, path} = resolveDriveAlias(drives, segments);

    // index.ts's `importResourceWithExtension`: a .vsdx is imported, not edited.
    const needsImport = path.toLowerCase().endsWith('.vsdx');
    const [imported, setImported] = useState<string | undefined>();
    const [importing, setImporting] = useState(needsImport);
    const [importError, setImportError] = useState<unknown>();
    const importStarted = useRef(false);

    useEffect(() => {
        if (!needsImport || !serverUrl || !drive || importStarted.current) {
            return;
        }
        importStarted.current = true;
        const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
        const target = `${path}_${stamp}.drawio`;
        copyResource(serverUrl, drive.id, path, target).then(({error}) => {
            if (error) throw error;
            setImported(target);
        }).catch((e) => {
            setImportError(e);
        }).finally(() => {
            setImporting(false);
        });
    }, [drive?.id, needsImport, path, serverUrl]);

    if (drivesError && !drive) {
        return <AppWrapper isLoading={false} loadingError={{message: (drivesError as Error).message}}>{null}</AppWrapper>;
    }
    if (!drive) {
        return <AppWrapper isLoading={drivesLoading} loadingError={!drivesLoading ? {message: 'File not found'} : null}>{null}</AppWrapper>;
    }
    if (importError) {
        return <AppWrapper isLoading={false} loadingError={{message: (importError as Error).message}}>{null}</AppWrapper>;
    }
    if (needsImport && !imported) {
        return <AppWrapper isLoading={importing} loadingError={null}>{null}</AppWrapper>;
    }

    const effectivePath = imported ?? path;
    return <DrawIoForDrive driveId={drive.id} driveAlias={(drive as Space & {driveAlias?: string}).driveAlias} path={effectivePath}/>;
}

function DrawIoForDriveInner({driveId, driveAlias, path, resourceModels}: ResourceProps) {
    const serverUrl = useServerUrl();
    const [loading, setLoading] = useState(!resourceModels.length);
    const [error, setError] = useState<unknown>();
    const [content, setContent] = useState<string | undefined>();
    const [contentLoading, setContentLoading] = useState(false);
    const [contentError, setContentError] = useState<unknown>();

    const load = useCallback(() => {
        return fetchResourcesByPath(serverUrl, driveId, path).then((result) => {
            if ('error' in result) {setError(result.error);}
        });
    }, [driveId, path, serverUrl]);
    useDidMount(() => { load().finally(() => setLoading(false)); });

    const self = resourceModels[0] ? resourceModelToResource(resourceModels[0]) : undefined;

    const loadContent = useCallback(async () => {
        if (!serverUrl || !self) {return;}
        setContentLoading(true);
        setContentError(undefined);
        try {
            const {content, error} = await fetchFileContent(serverUrl, driveId, path);
            if (error) throw error;
            setContent(content ?? '');
        } catch (e) {
            setContentError(e);
        } finally {
            setContentLoading(false);
        }
    }, [driveId, path, self?.id, serverUrl]);

    useEffect(() => { if (self) {void loadContent();} }, [loadContent, self?.id]);

    const failure = error ?? contentError;
    const loadingError = failure ? {message: (failure as Error).message} : (!loading && !self ? {message: 'File not found'} : null);
    const isReadOnly = self ? !self.permissions.includes('W') : true;
    const [currentContent, setCurrentContent] = useState<string | null>(null);
    const [dirty, setDirty] = useState(false);
    const seeded = useRef(false);

    useEffect(() => {
        if (content === undefined || seeded.current) {return;}
        seeded.current = true;
        setCurrentContent(content);
    }, [content]);

    async function save(xml: string) {
        if (!serverUrl) {return;}
        const {error} = await saveFileContent(serverUrl, driveId, path, xml, self?.mime ?? 'application/octet-stream', {etag: self?.etag});
        if (error) throw error;
        setDirty(false);
        await fetchResourcesByPath(serverUrl, driveId, path);
        await loadContent();
    }

    function close() {
        closeEditor(driveAlias, path);
    }

    async function requestClose() {
        if (!dirty) {close(); return;}
        const choice = await openDialogRoute<string>(Screens.UNSAVED_CHANGES);
        if (choice === 'save') { if (currentContent !== null) {await save(currentContent);} close(); }
        else if (choice === 'discard') { close(); }
    }

    return (
        <AppWrapper isLoading={loading || contentLoading} loadingError={loadingError} resource={self} subtitle={self ? formatSize(self.size) : undefined} onClose={requestClose} details={self ? <ViewerDetails resource={self} driveId={driveId}/> : null}>
            {self && currentContent !== null ? (
                <DrawioEditor resource={self} currentContent={currentContent} isReadOnly={isReadOnly} isDirty={dirty} onUpdateContent={(xml) => { setCurrentContent(xml); setDirty(true); }} onSave={() => save(currentContent!)} onClose={requestClose}/>
            ) : null}
        </AppWrapper>
    );
}

export default withDatabase(enhance(DrawIoRoute));
