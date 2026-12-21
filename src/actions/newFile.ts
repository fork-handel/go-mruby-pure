import type {Resource} from '@/api/rest/webdav';
import {fetchResourcesByPath} from '@/commands/remote/resource';
import {getDriveById} from '@/queries/servers/drive';
import {queryResourcesByParentPath, queryResourcesByPath} from '@/queries/servers/resource';
import {toUrlDriveAlias} from '@/utils/drive_alias';
import {resourceModelToResource} from '@/utils/resources';
import type {Drive} from '@/api/rest/types';
import {showErrorMessage, showMessage} from '@/store/messages_store';
import {errorMessage} from '@/api/error';
import {canCreateInFolder, type ActionContext, type FileAction} from '@/actions/types';
import {getAppsState, type ApplicationFileExtension} from '@/store/apps_store';
import {isInsideVault} from '@plaatfm/extension-system/vault';
import DatabaseManager from '@/database/manager';
import {logError, logWarning} from '@/utils/log';
import NetworkManager from '@/managers/network_manager';

async function getActiveClient() {
    const serverUrl = await DatabaseManager.getActiveServerUrl();
    if (!serverUrl) throw new Error('No active server');
    return {client: NetworkManager.getClient(serverUrl), serverUrl};
}

/**
 * Ported from web-app-files/src/composables/actions/files/
 * useFileActionsCreateNewFile.ts — the + New menu's per-file-type entries.
 *
 * Which types appear is not a list in this file: it is whatever each app's
 * `appInfo` claims with a `newFileMenu` (packages/extension-system/apps.ts). The text editor
 * contributes Note and Markdown; external editors contribute whatever
 * /app/list marks `allow_creation`.
 */
const joined = (a: string, b: string) => `${a}/${b}`.replace(/\/+/g, '/');

/**
 * `useFileActionsCreateNewFile.ts:139-155`: one entry per extension, the
 * `hasPriority` claim winning when several apps claim the same type.
 */
export function creatableClaims(): ApplicationFileExtension[] {
    const byExtension = new Map<string, ApplicationFileExtension>();
    for (const claim of getAppsState().fileExtensions) {
        if (!claim.newFileMenu || !claim.extension) continue;
        const existing = byExtension.get(claim.extension);
        if (!existing || claim.hasPriority) byExtension.set(claim.extension, claim);
    }
    return [...byExtension.values()];
}

/** The label the menu entry shows — the app's own `menuTitle()`. */
export function newFileMenuTitle(claim: ApplicationFileExtension) {
    return claim.newFileMenu?.menuTitle() ?? claim.extension ?? 'New file';
}

/**
 * External editors (Collabora, …) load the file server-side through the external preview
 * bridge, so they would write into a vault as cleartext-to-them but
 * ciphertext to everyone else. Vue disables those entries inside a vault.
 */
export function isCreatableIn(claim: ApplicationFileExtension, folderPath: string) {
    return !(claim.app?.startsWith('external-') && isInsideVault(folderPath));
}

/** `resolveFileNameDuplicate`: "New file.txt" taken → "New file (1).txt". */
export function resolveDuplicate(base: string, extension: string, taken: Set<string>) {
    let candidate = `${base}.${extension}`;
    for (let n = 1; taken.has(candidate); n++) candidate = `${base} (${n}).${extension}`;
    return candidate;
}

/**
 * The name the create modal opens with. Apps may override the "New file"
 * prefix via `newFileMenu.defaultName` (e.g. "New notebook.ocnb").
 */
export function defaultNewFileName(claim: ApplicationFileExtension, siblings: Resource[]) {
    const base = claim.newFileMenu?.defaultName?.() ?? 'New file';
    return resolveDuplicate(base, claim.extension ?? '', new Set(siblings.map((r) => r.name)));
}

/**
 * Creates the file and returns its path: through the app's own
 * `createFileHandler` when it has one (external's template copy), as a folder
 * for folder-type claims, otherwise as an empty PUT.
 */
export async function createFromClaim(
    claim: ApplicationFileExtension,
    {driveId, currentFolder, fileName}: {driveId: string; currentFolder: Resource; fileName: string},
) {
    if (claim.createFileHandler) {
        const resource = await claim.createFileHandler({fileName, driveId, currentFolder});
        return resource.path;
    }

    const {client, serverUrl} = await getActiveClient();
    const path = joined(currentFolder.path, fileName);
    if (claim.type === 'folder') await client.mkcol(driveId, path);
    else await client.putFile(driveId, path, '', claim.mimeType ?? 'text/plain');
    return path;
}

async function siblings(ctx: ActionContext): Promise<Resource[]> {
    const serverUrl = await DatabaseManager.getActiveServerUrl();
    if (!serverUrl) return [];
    const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
    try {
        const models = await queryResourcesByParentPath(database, ctx.driveId, ctx.path).fetch();
        return models.map(resourceModelToResource);
    } catch (e) {
        logWarning('Failed siblings', e);
        return [];
    }
}

/** Names directly under `path` in `driveId`, for dialog-route validation and
 *  duplicate-name suggestion (routes must not query the database directly). */
export async function fetchSiblingNames(driveId: string, path: string): Promise<string[]> {
    const serverUrl = await DatabaseManager.getActiveServerUrl();
    if (!serverUrl) return [];
    const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
    try {
        const models = await queryResourcesByParentPath(database, driveId, path).fetch();
        return models.map((m) => resourceModelToResource(m).name);
    } catch (e) {
        logWarning('Failed siblings', e);
        return [];
    }
}

async function currentFolder(ctx: ActionContext): Promise<Resource | undefined> {
    const serverUrl = await DatabaseManager.getActiveServerUrl();
    if (!serverUrl)
        return {
            id: '',
            name: ctx.path.split('/').filter(Boolean).pop() ?? '',
            path: ctx.path,
            type: 'folder',
        } as Resource;
    const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
    try {
        const models = await queryResourcesByPath(database, ctx.driveId, ctx.path).fetch();
        if (models[0]) return resourceModelToResource(models[0]);
    } catch (e) {
        logWarning('Failed currentFolder', e);
        // fall through to minimal folder
    }
    return {id: '', name: ctx.path.split('/').filter(Boolean).pop() ?? '', path: ctx.path, type: 'folder'} as Resource;
}

/**
 * useFileActionsCreateNewFolder.ts. web validates the name in the modal
 * (`useIsResourceNameValid`); this port's generic prompt can only reject
 * afterwards, so a clash surfaces as an error message.
 */
const newFolderAction: FileAction = {
    id: 'create-new-folder',
    label: 'Folder',
    icon: 'folder',
    priority: 1,
    // useFileActionsCreateNewFolder's isVisible: currentFolder.canCreate().
    isEnabled: (ctx) => canCreateInFolder(ctx),
    run: async (ctx) => {
        const taken = new Set((await siblings(ctx)).map((r) => r.name));
        let suggestion = 'New folder';
        for (let n = 1; taken.has(suggestion); n++) suggestion = `New folder (${n})`;

        const name = await ctx.prompt('Folder name', suggestion);
        if (!name) return;
        if (taken.has(name)) {
            showErrorMessage({title: `The name »${name}« is already taken`});
            return;
        }
        try {
            const {client, serverUrl} = await getActiveClient();
            await client.mkcol(ctx.driveId, joined(ctx.path, name));
            await fetchResourcesByPath(serverUrl, ctx.driveId, ctx.path);
        } catch (e) {
            logError('Failed to create folder', e);
            showErrorMessage({title: 'Failed to create folder', desc: errorMessage(e)});
        }
    },
};

/**
 * useFileActionsCreateNewFile.ts's `actions` computed: one action per
 * creatable file type, labelled with the app's own `menuTitle()`. Resolved on
 * every call because external editors' creatable types only arrive with
 * /app/list.
 */
export function newFileActions(): FileAction[] {
    return creatableClaims().map(
        (claim): FileAction => ({
            id: `create-new-file-${claim.extension}`,
            label: newFileMenuTitle(claim),
            icon: 'plus',
            priority: 2,
            isEnabled: (ctx) => isCreatableIn(claim, ctx.path) && canCreateInFolder(ctx),
            run: async (ctx) => {
                const folder = await currentFolder(ctx);
                if (!folder) return;

                const siblingList = await siblings(ctx);
                const taken = new Set(siblingList.map((r) => r.name));
                const fileName = await ctx.prompt('File name', defaultNewFileName(claim, siblingList));
                if (!fileName) return;
                // Mirror newFolderAction above: refuse a name a sibling already
                // owns instead of letting the empty PUT in createFromClaim
                // silently truncate the existing file.
                if (taken.has(fileName)) {
                    showErrorMessage({title: `The name »${fileName}« is already taken`});
                    return;
                }

                try {
                    const created = await createFromClaim(claim, {
                        driveId: ctx.driveId,
                        currentFolder: folder,
                        fileName,
                    });
                    showMessage({title: `»${fileName}« was created successfully`});
                    const serverUrl = await DatabaseManager.getActiveServerUrl();
                    if (serverUrl) {
                        await fetchResourcesByPath(serverUrl, ctx.driveId, ctx.path);
                    }
                    // Same route shape as sheets.ts's openDefaultApp: the app's route
                    // segment, then the drive alias, then the file's path.
                    let driveAlias: string | undefined = (ctx.drive as Drive | undefined)?.driveAlias;
                    if (!driveAlias && serverUrl) {
                        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
                        try {
                            driveAlias = (await getDriveById(database, ctx.driveId))?.driveAlias;
                        } catch (e) {
                            logWarning('Failed to resolve drive alias', e);
                        }
                    }
                    if (claim.routeName && driveAlias) {
                        ctx.navigate(joined(`/${claim.routeName}/${toUrlDriveAlias(driveAlias)}`, created));
                    }
                } catch (e) {
                    logError('Failed to create file', e);
                    showErrorMessage({title: 'Failed to create file', desc: errorMessage(e)});
                }
            },
        }),
    );
}

/**
 * useUploadActions.ts's list, in its order: new folder, one entry per
 * creatable file type, new shortcut. `create-new-shortcut` is the existing
 * FileAction in actions/files.ts, imported by the registration site to avoid
 * a cycle back into this module.
 */
export function uploadMenuActions(newShortcut: FileAction | undefined): FileAction[] {
    return [newFolderAction, ...newFileActions(), ...(newShortcut ? [newShortcut] : [])];
}
