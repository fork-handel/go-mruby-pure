import {
  buildSpace,
  isIncomingShareResource,
  isProjectSpaceResource,
  isShareRoot,
  isSpaceResource,
  isTrashResource,
  spaceCan,
} from '@plaatfm/core/client/domain';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import {
  isDriveDisabled,
  isPersonalDrive,
  isProjectDrive,
  spaceSpecial,
} from '@plaatfm/core/client/rest/drives';
import {isCastAvailable} from '@plaatfm/core/lib/cast/cast';
import {can, isDriveAdmin} from '@plaatfm/core/store/abilities_store';
import {
  archiverUrl,
  canPermanentlyDelete,
  canRenameShares,
  canShare,
} from '@plaatfm/core/store/capabilities_store';
import {hasClipboard} from '@plaatfm/core/store/clipboard_store';
import {getVaultRoot, isVaultUnlocked} from '@plaatfm/core/store/vault_store';
import {toUrlDriveAlias} from '@plaatfm/core/utils/drive_alias';
import {parentPath} from '@plaatfm/core/utils/path';
import {isInsideVault} from '@plaatfm/core/utils/vault';
import type {Resource} from '@plaatfm/core/client/rest/webdav';


/** What a `menuItem`'s `isEnabled` rule reads: the selection, the drive and what the server allows. */
function resourceContext(resource: Resource) {
    return {
        ...resource,
        // The resource itself, for `args`: `permissions` above is a list, not the DAV string.
        value: resource,
        parent: parentPath(resource.path),
        // Rules test `includes` on a list, and a DAV permission string is a list of letters.
        permissions: resource.permissions.split(''),
        isTrash: isTrashResource(resource),
        isSpace: isSpaceResource(resource),
        isProjectSpace: isProjectSpaceResource(resource),
        isIncomingShare: isIncomingShareResource(resource),
        isShareRoot: isShareRoot(resource),
        isShareMount: !!resource.driveId,
        isSyncEnabled: !!resource.syncEnabled,
        isLocked: !!resource.locked,
        hasPrivateLink: !!resource.privateLink,
        hasDownloadURL: !!resource.downloadURL,
        hiddenToggled: !resource.hidden,
        isUrlShortcut: resource.name.endsWith('.url'),
        isPreviewableImage: !!resource.mime?.includes('image/') && !!resource.hasPreview,
    };
}

export function menuContext(ctx: MenuSelection) {
    const {serverUrl, drive, resources} = ctx;
    const space = drive && isProjectDrive(drive) ? buildSpace(drive) : undefined;
    const admin = isDriveAdmin(serverUrl);

    const archiveName = resources.length === 1 ? resources[0].name : 'download';

    return {
        driveId: ctx.driveId,
        path: ctx.path,
        selected: resources,
        paths: resources.map((r) => r.path),
        names: resources.map((r) => r.name),
        ids: resources.map((r) => r.fileId ?? r.id),
        archiveName,
        resources: resources.map(resourceContext),
        capabilities: {
            canCast: isCastAvailable(),
            canFavorite: can(serverUrl, 'create', 'Favorite'),
            canPermanentlyDelete: canPermanentlyDelete(serverUrl),
            canRenameShares: canRenameShares(serverUrl),
            canShare: canShare(serverUrl),
            archiverUrl: archiverUrl(serverUrl) ?? '',
            hasArchiver: !!archiverUrl(serverUrl),
        },
        clipboard: {hasItems: hasClipboard()},
        folder: {
            // An unresolved folder must not blank the menu (see canCreatePermissions).
            canCreate: ctx.folderPermissions === undefined || ctx.folderPermissions.includes('CK'),
            inVault: isInsideVault(ctx.path),
        },
        drive: {
            value: drive,
            id: drive?.id ?? '',
            name: drive?.name ?? '',
            description: drive?.description ?? '',
            hasId: !!drive?.id,
            hasImage: !!drive && !!spaceSpecial(drive, 'image'),
            isDisabled: !!drive && isDriveDisabled(drive),
            alias: drive?.driveAlias ? toUrlDriveAlias(drive.driveAlias) : '',
            isPersonal: !!drive && isPersonalDrive(drive),
            isProject: !!drive && isProjectDrive(drive),
        },
        space: {
            canBeDeleted: spaceCan.beDeleted(space, admin),
            canDisable: spaceCan.disable(space, admin),
            canEditDescription: spaceCan.editDescription(space, admin),
            canEditImage: spaceCan.editImage(space, admin),
            canEditQuota: spaceCan.editQuota(space, admin),
            canEditReadme: spaceCan.editReadme(space, admin),
            canRename: spaceCan.rename(space, admin),
            canRestore: spaceCan.restore(space, admin),
            canShare: spaceCan.share(space),
        },
        vault: {
            root: getVaultRoot() ?? '',
            isRoot:
                resources.length === 1 && resources[0].type === 'folder' && resources[0].path === getVaultRoot(),
        },
        app: {vault: {unlocked: isVaultUnlocked()}},
    };
}
