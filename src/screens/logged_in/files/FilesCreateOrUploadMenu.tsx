import {useEffect} from 'react';
import {Platform} from 'react-native';
import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';
import CreateOrUploadMenu from '@/screens/logged_in/files/CreateOrUploadMenu';
import {useAppBar} from '@/hooks/app_bar';
import {confirm, prompt} from '@plaatfm/core/utils/dialogs_store';
import {enqueue} from '@plaatfm/core/upload/queue';
import {pickFiles, pickMedia} from '@/screens/logged_in/files/ResourceUpload';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import {canCreatePermissions} from '@/utils/resource_permissions';
import type {Anchor} from '@plaatfm/ui/Popover';
import {useServerUrl} from '@plaatfm/core/context/server';
import {createFolderPath} from '@plaatfm/core/commands/remote/resource';
import {navigateToPath} from '@plaatfm/core/utils/navigation';

/**
 * The FAB's actual drop component (registered in extensions/files.ts in place
 * of the bare CreateOrUploadMenu.tsx): resolves the currently open
 * drive/folder off the route itself — the FAB mounts once at the layout, so it
 * has no MenuSelection to be handed — and builds the one the upload-menu
 * actions run against.
 */
/**
 * The open folder's MenuSelection and the upload handlers. A hook because the
 * GTK build draws this menu natively (ContentHeaderBar.gtk.tsx) and needs the same
 * context without rendering CreateOrUploadMenu.
 */
export function useCreateOrUpload() {
    // The open folder as the view that resolved it published it, not as this
    // works it out again. Every caller sits above the files route -- + New
    // fills `app.runtime.primary-action`, which the window renders from
    // (logged_in)/_layout -- and from up there `useLocalSearchParams` gives whatever
    // route the navigator has focused: nothing at all when you arrive from
    // another app, or, worse, the previous files route's, which resolves a
    // drive that is not the one on screen.
    //
    // No alias meant no drive, no drive meant no context, and no context meant
    // `availableActions` had nothing to offer -- so + New opened an empty menu
    // and said nothing, until a reload of a files url happened to fix it.
    const {driveId, path, folderPermissions} = useAppBar();
    const serverUrl = useServerUrl();
    // Upstream's `currentFolder.canCreate()`: a read-only folder (a space
    // shared viewer-only, say) offers neither creation nor upload.
    const canCreate = canCreatePermissions(folderPermissions);

    // Keep the open folder's listing in the DB so create actions that read
    // local data (e.g. name suggestion) see it. (Replaces the old react-query
    // cache-warming `useResources` subscription.)
    useEffect(() => {
        if (driveId && serverUrl) {
            void fetchResourcesByPath(serverUrl, driveId, path);
        }
    }, [driveId, path, serverUrl]);

    const context: MenuSelection | undefined = driveId
        ? {
              serverUrl,
              driveId,
              path,
              // The upload menu acts on the open folder, never on a selection.
              resources: [],
              folderPermissions,
          }
        : undefined;

    async function onUpload(directory: boolean, pick = pickFiles) {
        if (!driveId) return;
        const files = await pick(directory);
        if (!files.length) return;
        const relative = (f: unknown) => (f as {webkitRelativePath?: string}).webkitRelativePath;
        if (directory) {
            // Create every intermediate folder (parents before children, deduped)
            // before queuing files, so nested PUTs don't 409 against a missing
            // parent collection.
            // ponytail: no per-directory conflict check (existing subfolder is
            // just reused) and the queue's name-collision check below only
            // compares top-level names, so a nested path never triggers
            // ResourceConflictModal — add depth-aware conflict checking here if
            // folder-upload collisions turn out to matter in practice.
            const dirs = [
                ...new Set(
                    files.flatMap((f) => {
                        const rel = relative(f) ?? '';
                        const parts = rel.split('/').slice(0, -1);
                        return parts.map((_, i) => parts.slice(0, i + 1).join('/'));
                    }),
                ),
            ].sort((a, b) => a.split('/').length - b.split('/').length);
            for (const dir of dirs) {
                try {
                    if (!serverUrl) throw new Error('No active server');
                    const {error} = await createFolderPath(serverUrl, driveId, `${path}/${dir}`.replace(/\/+/g, '/'));
                    if (error) throw error;
                } catch {
                    // Already exists (or briefly unreachable) — the PUT below will surface a real failure.
                }
            }
        }
        const names = directory ? files.map((f) => relative(f) || (f as File).name) : undefined;
        void enqueue(driveId, path, files, names);
    }

    return {
        context,
        onUploadFiles: driveId && canCreate ? () => onUpload(false) : undefined,
        // Neither native picker can return a directory tree (see ResourceUpload.tsx).
        onUploadFolder: driveId && canCreate && Platform.OS === 'web' ? () => onUpload(true) : undefined,
        // The camera roll is unreachable from the document picker; on web the
        // file input already covers it.
        onUploadMedia: driveId && canCreate && Platform.OS !== 'web' ? () => onUpload(false, pickMedia) : undefined,
    };
}

export default function FilesCreateOrUploadMenu({
    onClose,
    section,
    anchor = null,
}: {
    onClose: () => void;
    section?: string;
    anchor?: Anchor | null;
}) {
    const upload = useCreateOrUpload();

    return (
        <CreateOrUploadMenu
            onClose={onClose}
            anchor={anchor}
            section={section === 'other' ? 'other' : 'files'}
            {...upload}
        />
    );
}
