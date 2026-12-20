import {errorMessage} from '@/api/error';
import type {Resource} from '@/api/rest/webdav';
import {logError} from '@/utils/log';
import {isPersonalDrive, isProjectDrive} from '@/api/rest/drives';
import type {Drive} from '@/api/rest/types';
import {fetchDrives} from '@/actions/remote/drive';
import {validateSpaceName} from '@/extensions/files/components/modals/CreateSpaceModal';
import {dedupeName} from '@/upload/resolveConflicts';
import {fetchResourcesByPath, fetchSharedWithMe, fetchTrash} from '@/actions/remote/resource';
import {toUrlDriveAlias} from '@/utils/drive_alias';
import {parentPath} from '@/utils/path';
import {getClipboard, clearClipboard, hasClipboard} from '@/store/clipboard_store';
import {getActiveOwner, replaceSelection} from '@/store/selection_store';
import {openSideBar, openSideBarPanel} from '@/store/side_bar_store';
import {showMessage, showErrorMessage} from '@/store/messages_store';
import {can} from '@/store/abilities_store';
import {archiverUrl, canPermanentlyDelete, canRenameShares, canShare} from '@/store/capabilities_store';
import {getVaultRoot, isVaultUnlocked, lockVault, unlockVault} from '@/store/vault_store';
import {createShortcutFlow} from '@/extensions/files/components/CreateShortcutFlow';
import {createLinkFlow} from '@/extensions/files/components/sidebar/links/CreateLinkFlow';
import {pickLocation} from '@/store/pickers_store';
import {getAppsState, openWithClaims} from '@/store/apps_store';
import {
    isIncomingShareResource,
    isProjectSpaceResource,
    isShareRoot,
    isSpaceResource,
    isTrashResource,
} from '@/api/domain';
import {allCan, canCreateInFolder, Permission, type ActionContext, type FileAction} from '@/actions/types';
import {Screens} from '@/constants';
import {openDialogRoute} from '@/store/dialogs_store';
import {downloadToDevice} from '@/download';
import {tryOpenURL} from '@/utils/url';
import DatabaseManager from '@/database/manager';
import NetworkManager from '@/managers/network_manager';

async function getActiveClient() {
    const serverUrl = await DatabaseManager.getActiveServerUrl();
    if (!serverUrl) throw new Error('No active server');
    return {client: NetworkManager.getClient(serverUrl), serverUrl};
}

const single = (ctx: ActionContext) => ctx.resources.length === 1;
const joined = (a: string, b: string) => `${a}/${b}`.replace(/\/+/g, '/');

function invalidateResources(serverUrl: string, ctx: ActionContext, path = ctx.path) {
    return fetchResourcesByPath(serverUrl, ctx.driveId, path);
}

function currentDrive(ctx: ActionContext): Drive | undefined {
    return ctx.drive as Drive | undefined;
}

const isVaultRoot = (ctx: ActionContext) =>
    single(ctx) && ctx.resources[0].type === 'folder' && ctx.resources[0].path === getVaultRoot();

function copyLinkToClipboard(url: string) {
    try {
        void navigator.clipboard?.writeText(url);
        showMessage({title: 'The link has been copied to your clipboard.'});
    } catch (e) {
        logError('Copy link failed', e);
        showErrorMessage({title: 'Copy link failed', desc: errorMessage(e)});
    }
}

/**
 * Plain-object ports of packages/web-app-files/src/composables/actions/files/*.
 * Web resolves these as `useFileActionsX()` composables reading Pinia stores;
 * here they read the equivalent valtio proxies in src/state/ directly, since
 * there is no reactive context to inject them through.
 */
// useFileActionsPaste.ts. Same-drive cut/copy uses client.move/client.copy, both
// of which take one driveId for source and destination. Crossing spaces
// only has a COPY route (client.copyCrossDrive — MOVE has no cross-drive
// counterpart in this app's webdav API), matching ConflictDialog's real
// constraint: moving across spaces isn't possible server-side either, so
// web offers a copy instead via SpaceMoveInfoModal, and so does this.
export const pasteAction: FileAction = {
    id: 'paste',
    label: 'Paste',
    icon: 'clipboard',
    priority: 25,
    isEnabled: () => hasClipboard(),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const {action, driveId: sourceDriveId, resources} = getClipboard();
        if (!sourceDriveId) return;

        if (sourceDriveId === ctx.driveId) {
            const op = action === 'cut' ? client.move : client.copy;
            await Promise.all(resources.map((r) => op(ctx.driveId, r.path, joined(ctx.path, r.name))));
            clearClipboard();
            await invalidateResources(serverUrl, ctx);
            return;
        }

        const copyAcrossDrives = async () => {
            await Promise.all(
                resources.map((r) =>
                    client.copyCrossDrive(sourceDriveId, r.path, ctx.driveId, joined(ctx.path, r.name)),
                ),
            );
            clearClipboard();
            await invalidateResources(serverUrl, ctx);
        };

        if (action === 'copy') {
            await copyAcrossDrives();
            return;
        }

        // Cutting across spaces: explain that a move isn't possible and offer
        // a copy instead. Cancelling leaves the clipboard untouched.
        const choice = await openDialogRoute<string>(Screens.SPACE_MOVE_INFO);
        if (choice === 'copy') await copyAcrossDrives();
    },
};

// useFileActionsFavorite.ts
export const favoriteAction: FileAction = {
    id: 'favorite',
    category: 'quaternary',
    label: 'Toggle favorite',
    icon: 'star',
    priority: 60,
    // useFileActionsFavorite.ts: nothing in the trash, and no space.
    isEnabled: (ctx) =>
        ctx.resources.length > 0 &&
        can(ctx.serverUrl, 'create', 'Favorite') &&
        !ctx.resources.some((r) => isTrashResource(r) || isSpaceResource(r)),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        await Promise.all(
            ctx.resources.map((r) =>
                r.favorite ? client.unfollowDriveItem(r.fileId ?? r.id) : client.followDriveItem(r.fileId ?? r.id),
            ),
        );
        await invalidateResources(serverUrl, ctx);
    },
};

// useFileActionsCreateNewFile.ts — web resolves the extension from an apps
// registry (Collabora, notebooks, …) that has no equivalent here, so this
// just creates a blank file at a prompted name.
export const createNewFileAction: FileAction = {
    id: 'create-new-file',
    label: 'New file',
    icon: 'plus',
    priority: 5,
    isEnabled: (ctx) => canCreateInFolder(ctx),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const name = await ctx.prompt('File name', 'New file.txt');
        if (!name) return;
        try {
            await client.putFile(ctx.driveId, joined(ctx.path, name), '', 'text/plain');
            await invalidateResources(serverUrl, ctx);
        } catch (e) {
            logError('Failed to create file', e);
            showErrorMessage({title: 'Failed to create file', desc: errorMessage(e)});
        }
    },
};

// useFileActionsCreateNewShortcut.ts — writes a Windows-style .url shortcut,
// same wire format useFileActionsOpenShortcut.ts below reads back.
export const createNewShortcutAction: FileAction = {
    id: 'create-new-shortcut',
    label: 'New shortcut',
    icon: 'external-link',
    priority: 6,
    isEnabled: (ctx) => canCreateInFolder(ctx),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const picked = await createShortcutFlow({driveId: ctx.driveId, path: ctx.path});
        if (!picked) return;
        const {name, url} = picked;
        const fileName = name.endsWith('.url') ? name : `${name}.url`;
        try {
            await client.putFile(
                ctx.driveId,
                joined(ctx.path, fileName),
                `[InternetShortcut]\nURL=${url}\n`,
                'application/internet-shortcut',
            );
            await invalidateResources(serverUrl, ctx);
            showMessage({title: 'Shortcut was created successfully'});
        } catch (e) {
            logError('Failed to create shortcut', e);
            showErrorMessage({title: 'Failed to create shortcut', desc: errorMessage(e)});
        }
    },
};

// useFileActionsDownloadFile.ts
export const downloadFileAction: FileAction = {
    id: 'download-file',
    category: 'tertiary',
    label: 'Download',
    icon: 'download',
    priority: 10,
    isEnabled: (ctx) => single(ctx) && ctx.resources[0].type === 'file',
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const resource = ctx.resources[0];
        return downloadToDevice(
            client.source(ctx.driveId, resource.path),
            resource.name,
            resource.mime,
            // oc:downloadURL, so the browser does the download itself rather than
            // us buffering the whole file first -- useDownloadFile.ts's own path.
            resource.downloadURL,
        );
    },
};

// useFileActionFallbackToDownload.ts
export const fallbackToDownloadAction: FileAction = {
    id: 'fallback-to-download',
    category: 'tertiary',
    label: 'Download',
    icon: 'download',
    priority: 11,
    isEnabled: (ctx) => single(ctx) && ctx.resources[0].type === 'file',
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const resource = ctx.resources[0];
        const ok = await ctx.confirm(`There is no preview available for »${resource.name}«. Download it instead?`);
        if (!ok) return;
        await downloadToDevice(
            client.source(ctx.driveId, resource.path),
            resource.name,
            resource.mime,
            resource.downloadURL,
        );
    },
};

// useFileActionsEmptyTrashBin.ts — a space-level action in web (shown from the
// Spaces list); ported here at drive scope. See also trash.ts's own
// "empty-trash" action, ported from TrashContextActions.vue for the Trash view.
export const emptyTrashBinAction: FileAction = {
    id: 'empty-trash-bin',
    destructive: true,
    label: 'Empty trash bin',
    icon: 'trash-2',
    priority: 90,
    isEnabled: (ctx) => canPermanentlyDelete(ctx.serverUrl),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const ok = await ctx.confirm(
            "Are you sure you want to permanently delete the items in the trash bin? You can't undo this action.",
        );
        if (!ok) return;
        await client.emptyTrash(ctx.driveId);
        await fetchTrash(serverUrl, ctx.driveId);
    },
};

// useFileActionsRestore.ts — simplified: no conflict-collision dialog (web's
// collectConflicts/collectResolveStrategies), each item is restored straight
// back to the path it was trashed from.
// ponytail: no conflict handling; add a name clash prompt if trash restores
// start clobbering existing files in practice.
export const restoreAction: FileAction = {
    id: 'restore',
    category: 'tertiary',
    label: 'Restore',
    icon: 'undo-2',
    priority: 15,
    // useFileActionsRestore.ts: restoring is the trash's action, not a file's.
    isEnabled: (ctx) => ctx.resources.length > 0 && ctx.resources.every(isTrashResource),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        await Promise.all(ctx.resources.map((r) => client.restore(ctx.driveId, r.id, r.path)));
        await fetchTrash(serverUrl, ctx.driveId);
        await Promise.all(
            [...new Set(ctx.resources.map((r) => parentPath(r.path)))].map((p) =>
                fetchResourcesByPath(serverUrl, ctx.driveId, p),
            ),
        );
    },
};

// useFileActionsShowDetails.ts
export const showDetailsAction: FileAction = {
    id: 'show-details',
    category: 'quaternary',
    label: 'Details',
    icon: 'info',
    priority: 200,
    isEnabled: (ctx) => ctx.resources.length > 0,
    run: (ctx) => {
        replaceSelection(getActiveOwner(), ctx.resources);
        openSideBar();
    },
};

// useFileActionsShowShares.ts — opens the sidebar's Shares panel (id
// "sharing" in sidebar/panels.ts's useSideBarPanels, same as web's
// openSideBarPanel('sharing')).
export const showSharesAction: FileAction = {
    id: 'show-shares',
    category: 'secondary',
    label: 'Share',
    icon: 'user-plus',
    priority: 70,
    isEnabled: (ctx) => single(ctx) && canShare(ctx.serverUrl),
    run: (ctx) => {
        replaceSelection(getActiveOwner(), ctx.resources);
        openSideBarPanel('sharing');
    },
};

// useFileActionsCopyPermanentLink.ts
export const copyPermanentLinkAction: FileAction = {
    id: 'copy-permanent-link',
    category: 'secondary',
    label: 'Copy permanent link',
    icon: 'link',
    priority: 80,
    isEnabled: (ctx) => single(ctx) && !!ctx.resources[0].privateLink,
    run: (ctx) => copyLinkToClipboard(ctx.resources[0].privateLink!),
};

// useFileActionsCreateLink.ts — opens CreateLinkModal.tsx for the
// role/password/expiry picker (see CreateLinkFlow.tsx), then copies the
// first created link. Simplified vs. web: no sharingPublicPasswordEnforcedFor
// capability gate.
export const createLinkAction: FileAction = {
    id: 'create-link',
    label: 'Create link',
    icon: 'link',
    priority: 81,
    isEnabled: (ctx) => ctx.resources.length > 0 && canShare(ctx.serverUrl),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const options = await createLinkFlow(ctx.resources.length);
        if (!options) return;
        const results = await Promise.all(
            ctx.resources.map((r) => client.createLink(ctx.driveId, r.id, {...options, displayName: 'Unnamed link'})),
        );
        const first = results[0]?.link?.webUrl;
        if (first) copyLinkToClipboard(first);
    },
};

// useFileActionsOpenShortcut.ts
export async function openShortcutResource(driveId: string, resource: Resource) {
    const {client} = await getActiveClient();
    try {
        const contents = await client.getFile(driveId, resource.path);
        const match = contents.match(/^URL=([^\r\n]+)/m);
        if (!match) throw new Error('unable to extract url');
        const raw = match[1].trim();
        const candidate = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(raw) ? raw : `https://${raw}`;
        const parsed = new URL(candidate);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            throw new Error('invalid shortcut URL');
        }
        tryOpenURL(parsed.href, (e) => {
            logError('Failed to open shortcut', e);
            showErrorMessage({title: 'Failed to open shortcut', desc: errorMessage(e)});
        });
    } catch (e) {
        logError('Failed to open shortcut', e);
        showErrorMessage({title: 'Failed to open shortcut', desc: errorMessage(e)});
    }
}

export const openShortcutAction: FileAction = {
    id: 'open-shortcut',
    category: 'primary',
    label: 'Open shortcut',
    icon: 'external-link',
    priority: 1,
    isEnabled: (ctx) => single(ctx) && ctx.resources[0].name.endsWith('.url'),
    run: (ctx) => openShortcutResource(ctx.driveId, ctx.resources[0]),
};

// useFileActionsDownloadArchive.ts — simplified: no archive-size limit check
// (this app's Capabilities type doesn't carry archiver max_size) and no
// vault/public-space gating (no per-space vault claim registry here either).
export const downloadArchiveAction: FileAction = {
    id: 'download-archive',
    category: 'tertiary',
    label: 'Download',
    icon: 'archive',
    priority: 12,
    isEnabled: (ctx) => {
        if (!archiverUrl(ctx.serverUrl) || ctx.resources.length === 0) return false;
        if (ctx.resources.length === 1 && ctx.resources[0].type !== 'folder') return false;
        return true;
    },
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const url = archiverUrl(ctx.serverUrl);
        if (!url) return;
        const archive = client.archiveSource(
            url,
            ctx.resources.map((r) => r.id),
        );
        const name = single(ctx) ? `${ctx.resources[0].name}.zip` : 'download.zip';
        return downloadToDevice(archive, name, 'application/zip');
    },
};

// useFileActionsUndoDelete.ts — same restore call as "restore" above; a
// separate id so an undo-snackbar can invoke it without the "restore"
// action's other trash-view wiring. isVisible is web's davTrashbin +
// personal/project gate, read off the cached drive instead of a capability
// flag (this app's Capabilities type has no davTrashbin field).
export const undoDeleteAction: FileAction = {
    id: 'undo-delete',
    label: 'Undo',
    icon: 'undo-2',
    priority: 16,
    isEnabled: (ctx) => {
        if (ctx.resources.length === 0) return false;
        const drive = currentDrive(ctx);
        return !!drive && (isPersonalDrive(drive) || isProjectDrive(drive));
    },
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        await Promise.all(ctx.resources.map((r) => client.restore(ctx.driveId, r.id, r.path)));
        await fetchTrash(serverUrl, ctx.driveId);
        await Promise.all(
            [...new Set(ctx.resources.map((r) => parentPath(r.path)))].map((p) =>
                fetchResourcesByPath(serverUrl, ctx.driveId, p),
            ),
        );
    },
};

// useFileActionsEnableSync.ts — mounts an incoming share (resource.driveId
// is only set on shares-with-me resources, see webclient.ts's Resource type).
export const enableSyncAction: FileAction = {
    id: 'enable-sync',
    category: 'tertiary',
    label: 'Enable sync',
    icon: 'check',
    priority: 65,
    isEnabled: (ctx) =>
        ctx.resources.length > 0 && ctx.resources.every((r) => r.driveId) && ctx.resources.some((r) => !r.syncEnabled),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        // useFileActionsEnableSync.ts mounts with remoteItem.id (fileId on our
        // Resource), not the jail wrapper id the row carries as `id`.
        const results = await Promise.allSettled(
            ctx.resources.map((r) => client.mountShare(r.driveId!, r.name, r.fileId ?? r.id)),
        );
        if (results.some((r) => r.status === 'fulfilled')) {
            // The mount flips @client.synchronize server-side; refetch so the
            // observing with-me view re-renders with sync enabled (upstream
            // patches the store field in place instead).
            await fetchSharedWithMe(serverUrl);
        }
        if (results.some((r) => r.status === 'rejected')) {
            showErrorMessage({title: 'Failed to enable sync for the selected share(s)'});
        }
    },
};

// useFileActionsDisableSync.ts — the unmount counterpart.
export const disableSyncAction: FileAction = {
    id: 'disable-sync',
    category: 'tertiary',
    label: 'Disable sync',
    icon: 'ban',
    priority: 66,
    isEnabled: (ctx) =>
        ctx.resources.length > 0 && ctx.resources.every((r) => r.driveId) && ctx.resources.some((r) => r.syncEnabled),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const results = await Promise.allSettled(ctx.resources.map((r) => client.unmountShare(r.driveId!, r.id)));
        if (results.some((r) => r.status === 'fulfilled')) {
            await fetchSharedWithMe(serverUrl);
        }
        if (results.some((r) => r.status === 'rejected')) {
            showErrorMessage({title: 'Failed to disable sync for the selected share(s)'});
        }
    },
};

// useFileActionsToggleHideShare.ts — FileAction.label can't switch on
// hidden state the way web's does, so this stays one static label.
export const toggleHideShareAction: FileAction = {
    id: 'toggle-hide-share',
    category: 'tertiary',
    label: 'Hide / unhide share',
    icon: 'eye-off',
    priority: 67,
    isEnabled: (ctx) => ctx.resources.length > 0 && ctx.resources.every((r) => r.driveId),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const hidden = !ctx.resources[0].hidden;
        const results = await Promise.allSettled(
            ctx.resources.map((r) => client.setShareHidden(r.driveId!, r.id, hidden)),
        );
        if (results.some((r) => r.status === 'fulfilled')) {
            await fetchSharedWithMe(serverUrl);
        }
        if (results.some((r) => r.status === 'rejected')) {
            showErrorMessage({
                title: hidden ? 'Failed to hide the share' : 'Failed to unhide the share',
            });
        }
    },
};

// useFileActionsCreateSpaceFromResource.ts — simplified: no ability check
// (no ability system here), no name-clash resolution on the copy, and
// name validation is submit-time (dialogs_store prompts have no live
// onInput/setError hook like upstream's modal) instead of blocking Create.
export const createSpaceFromResourceAction: FileAction = {
    id: 'create-space-from-resource',
    category: 'tertiary',
    label: 'Create Space from selection',
    icon: 'square-function',
    priority: 82,
    isEnabled: (ctx) => {
        const drive = currentDrive(ctx);
        return !!drive && isPersonalDrive(drive) && ctx.resources.length > 0;
    },
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        // Upstream pre-fills a suggested name ("New space", de-duplicated),
        // never the resource name — resource names are often invalid space
        // names (e.g. "e2e-file.txt" contains a dot).
        const projectSpaces = (await client.getDrives()).filter(isProjectDrive);
        const suggested = dedupeName('New space', new Set(projectSpaces.map((s) => s.name)));
        const name = await ctx.prompt('Space name', suggested);
        if (!name) return;
        const nameError = validateSpaceName(name);
        if (nameError) {
            showErrorMessage({title: nameError});
            return;
        }
        try {
            // Single folder: resolve its contents before creating anything,
            // so a failed listing leaves no orphan space (upstream order).
            let toCopy = ctx.resources;
            if (toCopy.length === 1 && toCopy[0].type === 'folder') {
                toCopy = (await client.list(ctx.driveId, toCopy[0].path)).children;
            }
            const created = await client.createDrive({name});
            const results = await Promise.allSettled(
                toCopy.map((r) => client.copyCrossDrive(ctx.driveId, r.path, created.id!, `/${r.name}`)),
            );
            const errors = results.filter((r) => r.status === 'rejected');
            if (errors.length) {
                errors.forEach((r) =>
                    logError('Failed to copy resource into new space', (r as PromiseRejectedResult).reason),
                );
                showMessage({
                    title: 'Space was created',
                    desc: 'Not all files could be copied.',
                    status: 'warning',
                });
            } else {
                showMessage({title: 'Space was created successfully'});
            }
            await fetchDrives(serverUrl);
        } catch (e) {
            logError('Creating space failed…', e);
            showErrorMessage({title: 'Creating space failed…', desc: errorMessage(e)});
        }
    },
};

// useFileActionsVaultLock.ts's lock — this app has one vault root at a time
// (state/vault.ts), so "is the vault root" is a path equality check instead
// of web's per-space vault claim lookup.
export const vaultLockAction: FileAction = {
    id: 'vault-lock',
    category: 'tertiary',
    label: 'Lock vault',
    icon: 'lock',
    priority: 83,
    isEnabled: (ctx) => isVaultRoot(ctx) && isVaultUnlocked(),
    run: (ctx) => {
        lockVault();
        showMessage({title: `»${ctx.resources[0].name}« was locked`});
    },
};

// useFileActionsVaultLock.ts's unlock — prompts for the passphrase directly
// rather than routing through a scheme-specific unlock screen.
export const vaultUnlockAction: FileAction = {
    id: 'vault-unlock',
    category: 'tertiary',
    label: 'Unlock vault',
    icon: 'lock-open',
    priority: 84,
    isEnabled: (ctx) => isVaultRoot(ctx) && !isVaultUnlocked(),
    run: async (ctx) => {
        const passphrase = await ctx.prompt('Vault passphrase');
        if (!passphrase) return;
        unlockVault(ctx.resources[0].path, passphrase);
    },
};

// ---------------------------------------------------------------------
// The five actions that used to sit in actions/index.ts, renamed to the
// names web uses (`navigate`, `delete-file`) so extensions/builtin/files.ts can
// register them under OpenCloud's own ids. index.ts's `download` is gone
// with them: it was a second copy of `download-file` above, and with both
// in one catalogue the context menu listed Download twice.
export const navigateAction: FileAction = {
    id: 'navigate',
    category: 'primary',
    label: 'Open',
    icon: 'folder',
    priority: 0,
    isEnabled: (ctx) => single(ctx) && ctx.resources[0].type === 'folder',
    run: (ctx) => ctx.navigate(ctx.resources[0].path),
};

export const renameAction: FileAction = {
    id: 'rename',
    category: 'tertiary',
    label: 'Rename',
    icon: 'edit',
    priority: 20,
    // useFileActionsRename.ts: a trashed item, a received share (without the
    // capability) and a project space root are all unrenameable, whatever the
    // permission letters say.
    isEnabled: (ctx) =>
        single(ctx) &&
        allCan(ctx.resources, Permission.Renameable) &&
        !isTrashResource(ctx.resources[0]) &&
        !isProjectSpaceResource(ctx.resources[0]) &&
        !(isIncomingShareResource(ctx.resources[0]) && !canRenameShares(ctx.serverUrl)),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const resource = ctx.resources[0];
        const name = await ctx.prompt('Rename', resource.name);
        if (!name || name === resource.name) return;
        try {
            await client.move(ctx.driveId, resource.path, joined(parentPath(resource.path), name));
            await invalidateResources(serverUrl, ctx);
        } catch (e) {
            logError('Failed to rename', e);
            showErrorMessage({title: 'Failed to rename', desc: errorMessage(e)});
        }
    },
};

export const copyAction: FileAction = {
    id: 'copy',
    category: 'tertiary',
    label: 'Copy to…',
    icon: 'copy',
    priority: 30,
    // useFileActionsCopy.ts: a space or a trashed item cannot be copied.
    isEnabled: (ctx) =>
        ctx.resources.length > 0 && !ctx.resources.some((r) => isSpaceResource(r) || isTrashResource(r)),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const target = await pickLocation(ctx.driveId, ctx.path, 'Copy here');
        if (!target) return;
        try {
            let changed = false;
            for (const r of ctx.resources) {
                const dest = joined(target, r.name);
                let overwrite = false;
                if (await client.exists(ctx.driveId, dest)) {
                    const ok = await ctx.confirm(`"${r.name}" already exists in this location. Replace it?`);
                    if (!ok) break;
                    overwrite = true;
                }
                await client.copy(ctx.driveId, r.path, dest, overwrite);
                changed = true;
            }
            if (changed) {
                await fetchResourcesByPath(serverUrl, ctx.driveId, target);
            }
        } catch (e) {
            logError('Failed to copy', e);
            showErrorMessage({title: 'Failed to copy', desc: errorMessage(e)});
        }
    },
};

export const moveAction: FileAction = {
    id: 'move',
    category: 'tertiary',
    label: 'Move to…',
    icon: 'move',
    priority: 40,
    // useFileActionsMove.ts: as copy, and a locked resource stays where it is.
    isEnabled: (ctx) =>
        allCan(ctx.resources, Permission.Moveable) &&
        !ctx.resources.some((r) => isSpaceResource(r) || isTrashResource(r) || r.locked),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const target = await pickLocation(ctx.driveId, ctx.path, 'Move here');
        if (!target) return;
        try {
            let changed = false;
            for (const r of ctx.resources) {
                const dest = joined(target, r.name);
                let overwrite = false;
                if (await client.exists(ctx.driveId, dest)) {
                    const ok = await ctx.confirm(`"${r.name}" already exists in this location. Replace it?`);
                    if (!ok) break;
                    overwrite = true;
                }
                await client.move(ctx.driveId, r.path, dest, overwrite);
                changed = true;
            }
            if (changed) {
                await invalidateResources(serverUrl, ctx);
                await fetchResourcesByPath(serverUrl, ctx.driveId, target);
            }
        } catch (e) {
            logError('Failed to move', e);
            showErrorMessage({title: 'Failed to move', desc: errorMessage(e)});
        }
    },
};

export const deleteFileAction: FileAction = {
    id: 'delete-file',
    category: 'tertiary',
    destructive: true,
    label: 'Delete',
    icon: 'trash',
    priority: 50,
    // useFileActionsDelete.ts: deleting a received share or a share root
    // removes someone else's data, and the trash has its own delete.
    isEnabled: (ctx) =>
        allCan(ctx.resources, Permission.Deletable) &&
        !ctx.resources.some((r) => isIncomingShareResource(r) || isTrashResource(r) || isShareRoot(r)),
    run: async (ctx) => {
        const {client, serverUrl} = await getActiveClient();
        const count = ctx.resources.length;
        const ok = await ctx.confirm(count === 1 ? `Delete ${ctx.resources[0].name}?` : `Delete ${count} items?`);
        if (!ok) return;
        try {
            await Promise.all(ctx.resources.map((r) => client.remove(ctx.driveId, r.path)));
            await invalidateResources(serverUrl, ctx);
            await fetchTrash(serverUrl, ctx.driveId);
        } catch (e) {
            logError('Failed to delete', e);
            showErrorMessage({title: 'Failed to delete', desc: errorMessage(e)});
        }
    },
};

export const FILE_ACTIONS: FileAction[] = [
    pasteAction,
    favoriteAction,
    createNewFileAction,
    createNewShortcutAction,
    downloadFileAction,
    fallbackToDownloadAction,
    emptyTrashBinAction,
    restoreAction,
    showDetailsAction,
    showSharesAction,
    copyPermanentLinkAction,
    createLinkAction,
    openShortcutAction,
    downloadArchiveAction,
    undoDeleteAction,
    enableSyncAction,
    disableSyncAction,
    toggleHideShareAction,
    createSpaceFromResourceAction,
    vaultLockAction,
    vaultUnlockAction,
    navigateAction,
    renameAction,
    copyAction,
    moveAction,
    deleteFileAction,
];

/**
 * useFileActions.ts's `editorActions`: every app whose `appInfo` claims the
 * selected resource, as an "Open with" entry. Derived from extension-system/apps rather
 * than baked into FILE_ACTIONS because external apps (Collabora, OnlyOffice,
 * M365) only register once /app/list answers — see extensions/office/queries.ts.
 *
 * Vue builds one action per *claim* (127 of them for the text editor alone,
 * all but one invisible for any given file); this builds one per app and
 * resolves the matching claim when it runs, which renders the same menu for a
 * fraction of the objects.
 *
 * `category: "primary"` groups these under one "Open with..." entry in
 * ContextActions.tsx, as Vue's menuItemsPrimaryDrop does. Unlike the previous
 * version, opening no longer goes through a file picker: Vue's editorActions
 * navigate straight to the app's route for the selected resource.
 */
export function openWithActions(): FileAction[] {
    const {apps} = getAppsState();
    return Object.keys(apps).map(
        (appId): FileAction => ({
            id: `open-with-${appId}`,
            label: `Open with ${apps[appId]?.name ?? appId}`,
            icon: 'external-link',
            priority: 2,
            category: 'primary',
            isEnabled: (ctx) => single(ctx) && openWithClaims(ctx.resources[0]).some((claim) => claim.app === appId),
            run: (ctx) => {
                const resource = ctx.resources[0];
                const claim = openWithClaims(resource).find((c) => c.app === appId);
                const drive = currentDrive(ctx);
                if (!claim?.routeName || !drive?.driveAlias) return;
                ctx.navigate(joined(`/${claim.routeName}/${toUrlDriveAlias(drive.driveAlias)}`, resource.path));
            },
        }),
    );
}
