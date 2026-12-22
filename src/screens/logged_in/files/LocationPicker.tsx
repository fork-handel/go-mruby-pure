import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useEffect, useMemo, useState} from 'react';

import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {useServerUrl} from '@plaatfm/core/context/server';
import {usePrefs} from '@/hooks/prefs';
import {usePickerState} from '@/hooks/pickers';
import {observeResourceByPath, observeResourcesByParentPath} from '@plaatfm/core/queries/servers/resource';
import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';
import {sortResources} from '@plaatfm/core/utils/resources';
import FilePickerModal from '@/screens/logged_in/modals/FilePickerModal';
import LocationPickerModal from '@/screens/logged_in/modals/LocationPickerModal';
import SaveAsModal from '@/screens/logged_in/modals/SaveAsModal';

import type {Database} from '@nozbe/watermelondb';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

/**
 * Watches the picker store and navigates to the picker dialog route when
 * a request appears; the route renders the controllers below and settles
 * the picker promise. Mounted once, beside app/(logged_in)/_layout.tsx.
 *
 * The request/settle split keeps `src/actions/*` free of component imports —
 * see the note in state/pickers.ts. Confirming/cancelling settles the picker
 * promise; dismissing the dialog route (backdrop/X/Escape/back) settles it
 * with null from the route's unmount cleanup.
 */

type BrowseViewBaseProps = {
    driveId: string;
    path: string;
    onNavigate: (folder: Resource) => void;
};

type ObservedBrowseProps = BrowseViewBaseProps & {
    self: ResourceModel | undefined;
    children: ResourceModel[];
};

/** A folder Resource for a path that hasn't loaded yet, or is the drive root. */
function placeholderFolder(driveId: string, path: string): Resource {
    return {
        id: driveId,
        name: '',
        path,
        type: 'folder',
        size: 0,
        mtime: '',
        permissions: '',
        favorite: false,
    };
}

function toResource(model: ResourceModel): Resource {
    return {
        id: model.remoteId,
        name: model.name ?? '',
        path: model.path,
        type: model.isFolder ? 'folder' : 'file',
        size: model.size ?? 0,
        mtime: model.lastModifiedDateTime ? new Date(model.lastModifiedDateTime).toISOString() : '',
        mime: model.mimeType,
        etag: model.etag,
        permissions: (model.permissionsActions ?? []).join(''),
        favorite: model.isFavorite ?? false,
    } as Resource;
}

/** Shared browse state behind every picker: fetch the open folder, let the modal navigate it. */
function useBrowseSync(driveId: string, path: string, self: ResourceModel | undefined, children: ResourceModel[]) {
    const serverUrl = useServerUrl();
    const {sortBy, sortDir, showHiddenFiles} = usePrefs();
    const [loading, setLoading] = useState(children.length === 0);

    useEffect(() => {
        if (!driveId || !serverUrl) {
            setLoading(false);
            return;
        }
        let cancelled = false;
        setLoading(children.length === 0);
        fetchResourcesByPath(serverUrl, driveId, path).finally(() => {
            if (!cancelled) {
                setLoading(false);
            }
        });
        return () => {
            cancelled = true;
        };
    }, [driveId, path, serverUrl]);

    const resources = useMemo(() => {
        const mapped = children.map(toResource).filter((r) => r.path !== path);
        const visible = showHiddenFiles ? mapped : mapped.filter((r) => !r.name.startsWith('.'));
        return sortResources(visible, sortBy, sortDir);
    }, [children, path, showHiddenFiles, sortBy, sortDir]);

    const currentFolder = self ? toResource(self) : placeholderFolder(driveId, path);
    return {resources, loading, currentFolder};
}

function LocationPickerView({
    driveId,
    path,
    self,
    children,
    onNavigate,
    submitButtonTitle,
    saving,
    error,
    onConfirm,
    onCancel,
}: ObservedBrowseProps & {
    submitButtonTitle?: string;
    saving?: boolean;
    error?: string;
    onConfirm: (folder: Resource) => void;
    onCancel: () => void;
}) {
    const browse = useBrowseSync(driveId, path, self, children);
    return (
        <LocationPickerModal
            {...browse}
            onNavigate={onNavigate}
            submitButtonTitle={submitButtonTitle}
            saving={saving}
            error={error}
            onConfirm={onConfirm}
            onCancel={onCancel}
        />
    );
}

function FilePickerView({
    driveId,
    path,
    self,
    children,
    onNavigate,
    allowedFileTypes,
    onConfirm,
    onCancel,
}: ObservedBrowseProps & {allowedFileTypes: string[]; onConfirm: (file: Resource) => void; onCancel: () => void}) {
    const browse = useBrowseSync(driveId, path, self, children);
    return (
        <FilePickerModal
            {...browse}
            onNavigate={onNavigate}
            allowedFileTypes={allowedFileTypes}
            onConfirm={onConfirm}
            onCancel={onCancel}
        />
    );
}

function SaveAsView({
    driveId,
    path,
    self,
    children,
    onNavigate,
    originalResourceName,
    onSave,
    onCancel,
}: ObservedBrowseProps & {
    originalResourceName: string;
    onSave: (folder: Resource, fileName: string) => void;
    onCancel: () => void;
}) {
    const browse = useBrowseSync(driveId, path, self, children);
    return (
        <SaveAsModal
            {...browse}
            onNavigate={onNavigate}
            originalResourceName={originalResourceName}
            onSave={onSave}
            onCancel={onCancel}
        />
    );
}

const withBrowseObservables = (Component: any) =>
    withDatabase(
        withObservables(
            ['driveId', 'path'],
            ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
                self: observeResourceByPath(database, driveId, path),
                children: observeResourcesByParentPath(database, driveId, path),
            }),
        )(Component),
    );

const ObservedLocationPickerView = withBrowseObservables(LocationPickerView) as React.ComponentType<
    BrowseViewBaseProps & {
        submitButtonTitle?: string;
        saving?: boolean;
        error?: string;
        onConfirm: (folder: Resource) => void;
        onCancel: () => void;
    }
>;
const ObservedFilePickerView = withBrowseObservables(FilePickerView) as React.ComponentType<
    BrowseViewBaseProps & {allowedFileTypes: string[]; onConfirm: (file: Resource) => void; onCancel: () => void}
>;
const ObservedSaveAsView = withBrowseObservables(SaveAsView) as React.ComponentType<
    BrowseViewBaseProps & {
        originalResourceName: string;
        onSave: (folder: Resource, fileName: string) => void;
        onCancel: () => void;
    }
>;

export default function PickerHost() {
    const {request} = usePickerState();

    useEffect(() => {
        if (!request) return;
        // Fresh mounts per request keep path state restarting at initialPath.
        navigateToScreen(Screens.PICKER);
    }, [request]);

    return null;
}

export function LocationPickerController({
    driveId,
    initialPath,
    submitButtonTitle,
    saving,
    error,
    onConfirm,
    onCancel,
}: {
    driveId: string;
    initialPath: string;
    submitButtonTitle?: string;
    saving?: boolean;
    error?: string;
    onConfirm: (folder: Resource) => void;
    onCancel: () => void;
}) {
    const [path, setPath] = useState(initialPath);
    return (
        <ObservedLocationPickerView
            driveId={driveId}
            path={path}
            onNavigate={(folder) => setPath(folder.path)}
            submitButtonTitle={submitButtonTitle}
            saving={saving}
            error={error}
            onConfirm={onConfirm}
            onCancel={onCancel}
        />
    );
}

export function FilePickerController({
    driveId,
    initialPath,
    allowedFileTypes,
    onConfirm,
    onCancel,
}: {
    driveId: string;
    initialPath: string;
    allowedFileTypes: string[];
    onConfirm: (file: Resource) => void;
    onCancel: () => void;
}) {
    const [path, setPath] = useState(initialPath);
    return (
        <ObservedFilePickerView
            driveId={driveId}
            path={path}
            onNavigate={(folder) => setPath(folder.path)}
            allowedFileTypes={allowedFileTypes}
            onConfirm={onConfirm}
            onCancel={onCancel}
        />
    );
}

export function SaveAsController({
    driveId,
    initialPath,
    originalResourceName,
    onSave,
    onCancel,
}: {
    driveId: string;
    initialPath: string;
    originalResourceName: string;
    onSave: (folder: Resource, fileName: string) => void;
    onCancel: () => void;
}) {
    const [path, setPath] = useState(initialPath);
    return (
        <ObservedSaveAsView
            driveId={driveId}
            path={path}
            onNavigate={(folder) => setPath(folder.path)}
            originalResourceName={originalResourceName}
            onSave={onSave}
            onCancel={onCancel}
        />
    );
}
