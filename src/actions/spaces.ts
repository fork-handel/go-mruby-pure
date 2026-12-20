import {buildSpace, spaceCan} from '@/api/domain';
import {isDriveAdmin} from '@/store/abilities_store';
import {isDriveDisabled, isPersonalDrive, isProjectDrive, spaceSpecial} from '@/api/rest/drives';
import type {Drive} from '@/api/rest/types';
import type {Resource} from '@/api/rest/webdav';
import {
    createDrive as createDriveAction,
    deleteDrive as deleteDriveAction,
    disableDrive as disableDriveAction,
    fetchDrives,
    restoreDrive as restoreDriveAction,
    updateDrive as updateDriveAction,
} from '@/actions/remote/drive';
import {errorMessage, isConflict} from '@/api/error';
import {logError} from '@/utils/log';
import {showErrorMessage, showMessage} from '@/store/messages_store';
import {openSideBarPanel} from '@/store/side_bar_store';
import type {ActionContext, FileAction} from '@/actions/types';
import {Screens} from '@/constants';
import {navigateToScreen} from '@/utils/navigation';
import {toUrlDriveAlias} from '@/utils/drive_alias';
import {dedupeName} from '@/upload/resolveConflicts';
import DatabaseManager from '@/database/manager';
import NetworkManager from '@/managers/network_manager';

type ActiveClient = Awaited<ReturnType<typeof getActiveClient>>['client'];

async function getActiveClient() {
    const serverUrl = await DatabaseManager.getActiveServerUrl();
    if (!serverUrl) throw new Error('No active server');
    return {client: NetworkManager.getClient(serverUrl), serverUrl};
}

const invalidateDrives = async (_ctx: ActionContext, serverUrl: string) => {
    await fetchDrives(serverUrl);
};

const isProject = (drive: Drive | undefined) => !!drive && isProjectDrive(drive);

/**
 * The space a space action acts on. `spaceCan` reads
 * `@libre.graph.permissions.actions` off the root, which `buildSpace` lifts
 * out -- gating on "is it a project space" alone offers Rename, Disable and
 * Delete to a member who may only look.
 */
const spaceOf = (ctx: ActionContext) => {
    const drive = ctx.drive;
    return drive && isProject(drive) ? buildSpace(drive) : undefined;
};

const SPACE_FOLDER = '/.space';

/** useSpaceHelpers.ts/useCreateSpace.ts: the `.space` folder holds a project
 * space's readme and image. MKCOL is idempotent the same way
 * FilesCreateOrUploadMenu.tsx treats a folder-upload's intermediate MKCOLs —
 * a conflict just means it already exists, and the PUT below surfaces any
 * real failure. */
async function ensureSpaceFolder(client: ActiveClient, driveId: string) {
    try {
        await client.mkcol(driveId, SPACE_FOLDER);
    } catch (e) {
        if (!isConflict(e)) {
            logError('Failed ensureSpaceFolder', e);
            throw e;
        }
    }
}

/**
 * useCreateSpace.ts `setSpaceImage`: write the image into the space's
 * `.space` folder, then point the drive's `image` special folder at the
 * written file. The server merges the opaque entry, so the readme reference
 * is left alone.
 */
export async function updateSpaceQuota(drive: Drive, total: number) {
    const {client, serverUrl} = await getActiveClient();
    await client.updateDrive(drive.id!, {quota: {total}});
    await fetchDrives(serverUrl);
}

export async function fetchSpaceImageFile(driveId: string, path: string, name: string, mime: string) {
    const {client} = await getActiveClient();
    const {bytes} = await client.getBytes(driveId, path);
    return new File([bytes], name, {type: mime});
}

export async function saveSpaceImageForDrive(drive: Drive, selected: File) {
    const {client, serverUrl} = await getActiveClient();
    await saveSpaceImage(client, drive, selected, selected.type, selected.name);
    await fetchDrives(serverUrl);
}

export async function saveSpaceImage(
    client: ActiveClient,
    drive: Drive,
    body: BodyInit,
    mime: string,
    fileName: string,
) {
    await ensureSpaceFolder(client, drive.id!);
    await client.putFile(drive.id!, `${SPACE_FOLDER}/${fileName}`, body, mime, {overwrite: true});
    const stat = await client.stat(drive.id!, `${SPACE_FOLDER}/${fileName}`).catch(() => undefined);
    const id = stat?.id || spaceSpecial(drive, 'image')?.id;
    await client.updateDrive(drive.id!, {
        name: drive.name,
        special: id ? [{specialFolder: {name: 'image'}, id}] : undefined,
    });
}

/**
 * useSpaceActionsSetIcon.ts's generateEmojiImage(): render the emoji onto a
 * canvas at the same 16:9 aspect ratio the space image uses, then upload it
 * the same way space-upload-image does.
 */
export async function setSpaceIcon(drive: Drive, emoji: string) {
    try {
        const {client, serverUrl} = await getActiveClient();
        const canvas = document.createElement('canvas');
        canvas.width = 720;
        canvas.height = 405;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('canvas unsupported');
        context.font = '280px sans-serif';
        context.textBaseline = 'middle';
        context.textAlign = 'center';
        context.fillText(emoji, canvas.width / 2, canvas.height / 2);

        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('failed to render icon');

        await saveSpaceImage(client, drive, blob, 'image/png', 'image.png');
        await fetchDrives(serverUrl);
        showMessage({title: 'Space icon was set successfully'});
    } catch (e) {
        logError('Failed to set space icon', e);
        showErrorMessage({title: 'Failed to set space icon', desc: errorMessage(e)});
    }
}

/**
 * useSpaceActionsDuplicate.ts: the special-folder references of `source`,
 * re-pointed at the same paths in the copy. The `.space` folder is copied with
 * the other root children, so each reference can be resolved by path in the
 * new space.
 */
async function copiedSpecialFolders(client: ActiveClient, source: Drive, targetId: string) {
    const specials = (source.special ?? []).filter((s) => s.specialFolder?.name && s.id);
    if (!specials.length) return [];
    const {children} = await client.list(source.id!, SPACE_FOLDER).catch(() => ({
        children: [] as Resource[],
    }));
    const byId = new Map(children.map((child) => [child.id, child]));

    const result: {specialFolder: {name: 'image' | 'readme'}; id: string}[] = [];
    for (const entry of specials) {
        const sourcePath = byId.get(entry.id!)?.path;
        if (!sourcePath) continue;
        const stat = await client.stat(targetId, sourcePath).catch(() => undefined);
        if (stat?.id) result.push({specialFolder: {name: entry.specialFolder!.name!}, id: stat.id});
    }
    return result;
}

/**
 * Space actions ported from packages/web-app-files/src/composables/actions/spaces/*.
 *
 * api/graph.ts now has createDrive/updateDrive/disableDrive/deleteDrive/
 * restoreDrive, which unlocks the mutating actions below — plus
 * navigate-to-trash, which only ever needed routing. editReadme/uploadImage
 * write to the space's `.space/` folder over WebDAV then PATCH the drive's
 * `special` reference, same as useSpaceActionsEditReadmeContent.ts/
 * SpaceImageModal.vue. members just opens the existing "sharing" sidebar
 * panel — SharesPanel.tsx already renders SpaceMembers.tsx there when no
 * itemId is selected, i.e. permissions on the drive root.
 *
 * Still not ported: vault lock/unlock (no vault claim registry exists for
 * spaces here — see extensions/builtin/vaultIndicator.ts's file-level note).
 * set-image/delete-image/duplicate are ported below from the same catalogue.
 */
export const SPACE_ACTIONS: FileAction[] = [
    // useSpaceActionsNavigateToTrash.ts — reads the already-fetched drives list
    // out of the query cache (populated by useDrives()) to resolve driveId ->
    // driveAlias for the route, and to reproduce web's isVisible gate (personal
    // or non-disabled project space).
    {
        id: 'navigate-to-trash',
        label: 'Open trash bin',
        icon: 'trash-2',
        priority: 95,
        isEnabled: (ctx) => {
            const drive = findDrive(ctx);
            if (!drive) return false;
            if (!isPersonalDrive(drive) && !isProjectDrive(drive)) return false;
            return drive.root?.deleted?.state !== 'trashed';
        },
        run: (ctx) => {
            const drive = findDrive(ctx);
            if (!drive?.driveAlias) return;
            ctx.navigate(`/files/trash/${toUrlDriveAlias(drive.driveAlias)}`);
        },
    },

    // useSpaceActionsCreate.ts — simplified: no ability check (no ability
    // system here). Opens CreateSpaceModal.tsx (name validation matching
    // useIsResourceNameValid's isSpaceNameValid) instead of the plain
    // ctx.prompt() this used before.
    {
        id: 'space-create',
        label: 'New Space',
        icon: 'plus',
        priority: 0,
        isEnabled: () => true,
        run: async () => {
            navigateToScreen(Screens.CREATE_SPACE);
        },
    },

    // useSpaceActionsRename.ts
    {
        id: 'space-rename',
        label: 'Rename',
        icon: 'pencil',
        priority: 10,
        isEnabled: (ctx) => spaceCan.rename(spaceOf(ctx), isDriveAdmin(ctx.serverUrl)),
        run: async (ctx) => {
            const {serverUrl} = await getActiveClient();
            const drive = findDrive(ctx);
            if (!drive) return;
            const name = await ctx.prompt('Space name', drive.name);
            if (!name || name === drive.name) return;
            try {
                const {error} = await updateDriveAction(serverUrl, drive.id!, {name});
                if (error) throw error;
                await invalidateDrives(ctx, serverUrl);
                showMessage({title: 'Space name was changed successfully'});
            } catch (e) {
                logError('Failed to rename space', e);
                showErrorMessage({title: 'Failed to rename space', desc: errorMessage(e)});
            }
        },
    },

    // useSpaceActionsEditDescription.ts
    {
        id: 'space-edit-description',
        label: 'Edit subtitle',
        icon: 'heading-2',
        priority: 20,
        isEnabled: (ctx) => spaceCan.editDescription(spaceOf(ctx), isDriveAdmin(ctx.serverUrl)),
        run: async (ctx) => {
            const {client, serverUrl} = await getActiveClient();
            const drive = findDrive(ctx);
            if (!drive) return;
            const description = await ctx.prompt('Space subtitle', drive.description);
            if (description === null) return;
            try {
                await client.updateDrive(drive.id!, {name: drive.name, description});
                await invalidateDrives(ctx, serverUrl);
                showMessage({title: 'Space subtitle was changed successfully'});
            } catch (e) {
                logError('Failed to change space subtitle', e);
                showErrorMessage({title: 'Failed to change space subtitle', desc: errorMessage(e)});
            }
        },
    },

    // useSpaceActionsEditReadmeContent.ts — simplified: a plain text prompt for
    // the markdown content instead of web's editor, which opens the file for
    // in-place editing after creating it. Here the content is asked up front
    // and written in one PUT.
    {
        id: 'space-edit-readme',
        label: 'Edit description',
        icon: 'file-text',
        priority: 21,
        isEnabled: (ctx) => spaceCan.editReadme(spaceOf(ctx), isDriveAdmin(ctx.serverUrl)),
        run: async (ctx) => {
            const {client, serverUrl} = await getActiveClient();
            const drive = findDrive(ctx);
            if (!drive) return;
            const content = await ctx.prompt('Readme content', '');
            if (content === null) return;
            try {
                await ensureSpaceFolder(client, drive.id!);
                await client.putFile(drive.id!, `${SPACE_FOLDER}/readme.md`, content, 'text/markdown', {
                    overwrite: true,
                });
                const stat = await client.stat(drive.id!, `${SPACE_FOLDER}/readme.md`).catch(() => undefined);
                const id = stat?.id || spaceSpecial(drive, 'readme')?.id;
                await client.updateDrive(drive.id!, {
                    name: drive.name,
                    special: id ? [{specialFolder: {name: 'readme'}, id}] : undefined,
                });
                await invalidateDrives(ctx, serverUrl);
                showMessage({title: 'Space description was changed successfully'});
            } catch (e) {
                logError('Failed to change space description', e);
                showErrorMessage({title: 'Failed to change space description', desc: errorMessage(e)});
            }
        },
    },

    // useSpaceActionsUploadImage.ts — picks a file the same way as before
    // (FilesCreateOrUploadMenu.tsx's plain <input type=file>), then previews it
    // in SpaceImageModal.tsx (on the space-image dialog route, like
    // CreateSpaceModal/EmojiPickerModal above) before uploading, instead of uploading
    // immediately on pick. No cropper (see SpaceImageModal.tsx's own note) —
    // the file still uploads as-is.
    {
        id: 'space-upload-image',
        label: 'Set image',
        icon: 'image-plus',
        priority: 22,
        isEnabled: (ctx) => spaceCan.editImage(spaceOf(ctx), isDriveAdmin(ctx.serverUrl)),
        run: async (ctx) => {
            const drive = findDrive(ctx);
            if (!drive?.id) return;
            navigateToScreen(Screens.SPACE_IMAGE, {driveId: drive.id, mode: 'upload'});
        },
    },

    // useSpaceActionsSetIcon.ts — web renders the emoji into a canvas and
    // uploads that as the space image; same `.space/image` special-folder
    // reference as space-upload-image above, just generated instead of picked.
    // EmojiPickerModal.tsx has no other call site in this port (no
    // oc-emoji-picker dependency, see its own header comment), so this is a
    // fixed 30-emoji grid rather than a full search.
    {
        id: 'space-set-icon',
        label: 'Set icon',
        icon: 'smile',
        priority: 23,
        isEnabled: (ctx) => spaceCan.editImage(spaceOf(ctx), isDriveAdmin(ctx.serverUrl)),
        run: async (ctx) => {
            const drive = findDrive(ctx);
            if (!drive?.id) return;
            navigateToScreen(Screens.SPACE_EMOJI, {driveId: drive.id});
        },
    },

    // useSpaceActionsSetImage.ts (registered by useFileActions.ts at the global
    // context point): take an existing image from the space and make it the
    // space image. Web opens the cropper; this port has none (see
    // SpaceImageModal.tsx), so it previews and uploads as-is, like
    // space-upload-image above.
    {
        id: 'space-set-image',
        label: 'Set as space image',
        icon: 'image',
        priority: 24,
        isEnabled: (ctx) => {
            if (ctx.resources.length !== 1) return false;
            const resource = ctx.resources[0];
            if (resource.type !== 'file' || !resource.mime?.includes('image/') || !resource.hasPreview) {
                return false;
            }
            return spaceCan.editImage(spaceOf(ctx), isDriveAdmin(ctx.serverUrl));
        },
        run: async (ctx) => {
            const drive = findDrive(ctx);
            const resource = ctx.resources[0];
            if (!drive?.id || !resource) return;
            navigateToScreen(Screens.SPACE_IMAGE, {
                driveId: drive.id,
                mode: 'existing',
                sourceDriveId: drive.id,
                sourcePath: resource.path,
                resourceName: resource.name,
                mime: resource.mime ?? 'image/png',
            });
        },
    },

    // useSpaceActionsDeleteImage.ts: drop the `.space` image file and clear the
    // drive's image special-folder reference.
    {
        id: 'space-delete-image',
        label: 'Delete image',
        icon: 'image-off',
        priority: 25,
        isEnabled: (ctx) => {
            const drive = findDrive(ctx);
            return (
                !!drive &&
                !!spaceSpecial(drive, 'image') &&
                spaceCan.editImage(spaceOf(ctx), isDriveAdmin(ctx.serverUrl))
            );
        },
        run: async (ctx) => {
            const {client, serverUrl} = await getActiveClient();
            const drive = findDrive(ctx);
            if (!drive?.id) return;
            const ok = await ctx.confirm(`Delete »${drive.name}« image?`);
            if (!ok) return;
            try {
                // The image is usually image.png (saveSpaceImage), but uploads kept
                // the picked file's name, so resolve the special id to its real path
                // first and only fall back to the canonical name.
                const imageId = spaceSpecial(drive, 'image')?.id;
                let imagePath = `${SPACE_FOLDER}/image.png`;
                if (imageId) {
                    const {children} = await client.list(drive.id, SPACE_FOLDER).catch(() => ({
                        children: [] as Resource[],
                    }));
                    imagePath = children.find((child) => child.id === imageId)?.path ?? imagePath;
                }
                await client.remove(drive.id, imagePath);
                await client.updateDrive(drive.id, {
                    special: [{specialFolder: {name: 'image'}, id: null}],
                });
                await invalidateDrives(ctx, serverUrl);
                showMessage({title: 'Space image was deleted successfully'});
            } catch (e) {
                logError('Failed to delete space image', e);
                showErrorMessage({title: 'Failed to delete space image', desc: errorMessage(e)});
            }
        },
    },

    // useSpaceActionsDuplicate.ts: create a space with the same description and
    // quota, copy every root child into it (WebDAV COPY recurses), then
    // re-point the readme/image special folders at the copies. A child that
    // fails to copy does not undo the new space; it is reported.
    {
        id: 'space-duplicate',
        label: 'Duplicate',
        icon: 'folders',
        priority: 26,
        isEnabled: (ctx) => {
            const drive = findDrive(ctx);
            // Web also requires create-all on Drive and membership; this port has no
            // ability system (space-create is ungated too), and selecting the space
            // from the drives list already means membership.
            return !!drive?.id && isProjectDrive(drive) && !isDriveDisabled(drive);
        },
        run: async (ctx) => {
            const {client, serverUrl} = await getActiveClient();
            const drive = findDrive(ctx);
            if (!drive?.id) return;
            try {
                const projectSpaces = (await client.getDrives()).filter(isProjectDrive);
                const name = dedupeName(drive.name ?? '', new Set(projectSpaces.map((s) => s.name)));
                const duplicated = await client.createDrive({
                    name,
                    description: drive.description,
                    quota: drive.quota?.total !== undefined ? {total: drive.quota.total} : undefined,
                });
                const duplicatedId = duplicated.id;
                if (!duplicatedId) throw new Error('The server did not return the new space.');

                const {children} = await client.list(drive.id, '/');
                const errors: unknown[] = [];
                for (const child of children) {
                    try {
                        await client.copyCrossDrive(drive.id, child.path, duplicatedId, child.path);
                    } catch (e) {
                        logError('Failed to copy space contents', e);
                        errors.push(e);
                    }
                }

                const special = await copiedSpecialFolders(client, drive, duplicatedId);
                if (special.length) {
                    await client.updateDrive(duplicatedId, {special});
                }

                await invalidateDrives(ctx, serverUrl);
                if (errors.length) {
                    showErrorMessage({
                        title: `Space »${name}« was created, but could not be duplicated completely`,
                        desc: errors.map((e) => errorMessage(e)).join('\n'),
                    });
                } else {
                    showMessage({title: `Space »${drive.name}« was duplicated successfully`});
                }
            } catch (e) {
                logError('Failed to duplicate space', e);
                showErrorMessage({title: `Failed to duplicate space »${drive.name}«`, desc: errorMessage(e)});
            }
        },
    },

    // useSpaceActionsShowMembers.ts — SharesPanel.tsx already renders
    // SpaceMembers.tsx (over graphShares.ts's listPermissions/invite/
    // updatePermission/deletePermission against the drive ROOT) whenever it's
    // opened with no itemId, so this just opens that panel.
    {
        id: 'space-members',
        label: 'Members',
        icon: 'users',
        priority: 60,
        isEnabled: (ctx) => spaceCan.share(spaceOf(ctx)),
        run: () => {
            openSideBarPanel('sharing');
        },
    },

    // useSpaceActionsEditQuota.ts — opens QuotaModal.tsx (preset sizes +
    // custom byte value) on the space-quota dialog route, like CreateSpaceModal/EmojiPickerModal
    // above, instead of a plain ctx.prompt() byte count. No ability check
    // either, see space-create.
    {
        id: 'space-edit-quota',
        label: 'Edit quota',
        icon: 'cloud',
        priority: 30,
        isEnabled: (ctx) => spaceCan.editQuota(spaceOf(ctx), isDriveAdmin(ctx.serverUrl)),
        run: async (ctx) => {
            const drive = findDrive(ctx);
            if (!drive?.id) return;
            navigateToScreen(Screens.SPACE_QUOTA, {driveId: drive.id});
        },
    },

    // useSpaceActionsDisable.ts — DrivesFactory.disableDrive, a soft delete
    // (isDriveDisabled() reads the resulting `root.deleted.state`).
    {
        id: 'space-disable',
        label: 'Disable',
        icon: 'circle-stop',
        priority: 40,
        isEnabled: (ctx) => spaceCan.disable(spaceOf(ctx), isDriveAdmin(ctx.serverUrl)),
        run: async (ctx) => {
            const {serverUrl} = await getActiveClient();
            const drive = findDrive(ctx);
            if (!drive) return;
            const ok = await ctx.confirm(`Disable Space »${drive.name}«? It can no longer be accessed.`);
            if (!ok) return;
            try {
                // The remote action marks the local row trashed, so the
                // projects list (which filters disabled spaces) drops it
                // without depending on the refetch carrying the new state.
                const {error} = await disableDriveAction(serverUrl, drive.id!);
                if (error) throw error;
                showMessage({title: 'Space was disabled successfully'});
            } catch (e) {
                logError('Failed to disable space', e);
                showErrorMessage({title: 'Failed to disable space', desc: errorMessage(e)});
            }
        },
    },

    // useSpaceActionsRestore.ts — the undo of space-disable above.
    {
        id: 'space-restore',
        label: 'Enable',
        icon: 'circle-play',
        priority: 41,
        isEnabled: (ctx) => spaceCan.restore(spaceOf(ctx), isDriveAdmin(ctx.serverUrl)),
        run: async (ctx) => {
            const {serverUrl} = await getActiveClient();
            const drive = findDrive(ctx);
            if (!drive) return;
            const ok = await ctx.confirm(`Enable Space »${drive.name}«? It can be accessed again.`);
            if (!ok) return;
            try {
                const {error} = await restoreDriveAction(serverUrl, drive.id!, drive.name);
                if (error) throw error;
                showMessage({title: 'Space was enabled successfully'});
            } catch (e) {
                logError('Failed to enable space', e);
                showErrorMessage({title: 'Failed to enable space', desc: errorMessage(e)});
            }
        },
    },

    // useSpaceActionsDelete.ts — permanent (DrivesFactory.deleteDrive's
    // `Purge: T`); web only allows deleting an already-disabled space.
    {
        id: 'space-delete',
        label: 'Delete',
        icon: 'trash-2',
        priority: 50,
        isEnabled: (ctx) => spaceCan.beDeleted(spaceOf(ctx), isDriveAdmin(ctx.serverUrl)),
        run: async (ctx) => {
            const {serverUrl} = await getActiveClient();
            const drive = findDrive(ctx);
            if (!drive) return;
            const ok = await ctx.confirm(`Delete Space »${drive.name}«? This action cannot be undone.`);
            if (!ok) return;
            try {
                const {error} = await deleteDriveAction(serverUrl, drive.id!);
                if (error) throw error;
                showMessage({title: 'Space was deleted successfully'});
            } catch (e) {
                logError('Failed to delete space', e);
                showErrorMessage({title: 'Failed to delete space', desc: errorMessage(e)});
            }
        },
    },
];

function findDrive(ctx: ActionContext): Drive | undefined {
    return ctx.drive;
}
