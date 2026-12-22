import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

import {ShareTypes} from '@plaatfm/core/client/domain';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

/**
 * Folders first, then by the chosen column. Moved unchanged from the deleted
 * src/queries/useResources.ts, where it sat beside the react-query hook.
 */
export function sortResources(items: Resource[], by: 'name' | 'size' | 'mtime', dir: 'asc' | 'desc') {
    const sign = dir === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
        if (a.type !== b.type) {
            return a.type === 'folder' ? -1 : 1;
        }
        if (by === 'size') {
            return (a.size - b.size) * sign;
        }
        if (by === 'mtime') {
            return (Date.parse(a.mtime) - Date.parse(b.mtime)) * sign;
        }
        return a.name.localeCompare(b.name) * sign;
    });
}

/**
 * FlashList cell key for a resource row/tile. FlashList recycles cells by
 * key, so a key of the bare id never re-renders a cell whose content changed
 * in place (a rename or move arriving over SSE, a lock or favorite toggle):
 * the row kept showing the old name until the view remounted. Including the
 * perceivable content fields in the key forces exactly those cells to
 * remount while membership changes (create/delete) keep stable keys.
 */
export function resourceCellKey(item: Resource): string {
    return [
        item.id,
        item.name,
        item.path,
        item.etag ?? '',
        item.mtime ?? '',
        item.size ?? '',
        item.favorite ? '1' : '0',
        item.locked ? '1' : '0',
    ].join('|');
}

/**
 * Maps a WatermelonDB ResourceModel to the webdav Resource shape used by the
 * files UI. Prefers the original raw JSON captured at write time so fields the
 * model doesn't flatten (permissions string, share types, etc.) survive intact.
 */
export function resourceModelToResource(model: ResourceModel): Resource {
    const raw = safeParseJSON<Record<string, any>>(model.rawJson) ?? {};
    return {
        id: model.remoteId || raw.id || model.id,
        fileId: raw.fileId,
        isInVault: raw.isInVault,
        name: model.name ?? raw.name ?? '',
        path: model.path || raw.path || '',
        type: model.isFolder ? 'folder' : raw.type === 'folder' ? 'folder' : 'file',
        size: model.size ?? raw.size ?? 0,
        mtime: raw.mtime ?? (model.lastModifiedDateTime ? new Date(model.lastModifiedDateTime).toUTCString() : ''),
        mime: model.mimeType ?? raw.mime,
        etag: model.etag ?? raw.etag,
        permissions: raw.permissions ?? '',
        favorite: model.isFavorite ?? raw.favorite ?? false,
        parentId: model.parentRemoteId ?? raw.parentId,
        owner: (model.createdBy as Resource['owner']) ?? raw.owner,
        shareTypes: raw.shareTypes,
        shareRoot: raw.shareRoot,
        locked: raw.locked,
        lockOwner: raw.lockOwner,
        lockTime: raw.lockTime,
        processing: raw.processing,
        privateLink: raw.privateLink,
        tags: model.tags ?? raw.tags,
        hasPreview: raw.hasPreview,
        extraProps: raw.extraProps,
        downloadURL: model.downloadUrl ?? raw.downloadURL,
        audio: (model.audio as Record<string, unknown>) ?? raw.audio,
        image: (model.image as Record<string, unknown>) ?? raw.image,
        photo: (model.photo as Record<string, unknown>) ?? raw.photo,
        location: (model.location as Record<string, unknown>) ?? raw.location,
        motionPhoto: (model.motionPhoto as Record<string, unknown>) ?? raw.motionPhoto,
        livePhoto: (model.livePhoto as Record<string, unknown>) ?? raw.livePhoto,
        driveId: model.driveId || raw.driveId,
        hidden: model.hidden ?? raw.hidden,
        syncEnabled: model.clientSynchronize ?? raw.syncEnabled,
        // Only emit share/trash markers when present. The domain predicates
        // (isShareResource/isTrashResource) use Object.hasOwn, so an undefined
        // key would falsely classify every resource as shared+trashed.
        ...(raw.sharedWith != null ? {sharedWith: raw.sharedWith} : {}),
        ...(raw.sharedBy != null ? {sharedBy: raw.sharedBy} : {}),
        ...(model.deletedState === 'trashed'
            ? {deletedAt: String((model.deleted as {at?: unknown})?.at ?? 'trashed')}
            : {}),
    };
}

/**
 * buildIncomingShareResource (web-client helpers/share/functions.ts), reduced
 * to the fields this app's Resource carries, for a sharedWithMe jail item:
 * the jail wrapper's driveId and @client.synchronize are what the
 * enable/disable-sync actions gate on, and remoteItem.id becomes fileId
 * because mounting posts it back as the remote item. sharedWith/sharedBy/
 * shareTypes are emitted only when the remote item actually carries
 * permissions -- the domain predicates classify by key presence.
 *
 * Upstream also derives sharePermissions (the Graph actions the role
 * allows); that mapping and the action gates keyed on it are spec 14.4,
 * so DAV permission letters stay "" here for now.
 */
export function shareItemToResource(item: Record<string, any>): Resource {
    const src = item.remoteItem ?? item;
    const permissions: any[] = src.permissions ?? [];
    const sharedWith = permissions.flatMap((p) => {
        const identity = p.grantedToV2?.group ?? p.grantedToV2?.user;
        if (!identity) {
            return [];
        }
        const userType = p.grantedToV2?.user?.['@libre.graph.userType'];
        const shareType = p.grantedToV2?.group
            ? ShareTypes.group
            : userType === 'Guest'
              ? ShareTypes.guest
              : userType === 'Federated'
                ? ShareTypes.remote
                : ShareTypes.user;
        return [{id: identity.id, displayName: identity.displayName, shareType}];
    });
    const sharedBy = permissions
        .map((p) => p.invitation?.invitedBy?.user)
        .filter(Boolean)
        .reduce(
            (acc: {id?: string; displayName?: string}[], u: any) =>
                acc.some((x) => x.id === u.id) ? acc : [...acc, u],
            [],
        );
    const name = String(item.name ?? src.name ?? '');
    return {
        id: String(item.id ?? src.id),
        fileId: src.id,
        driveId: item.parentReference?.driveId,
        name,
        path: `/${name}`,
        type: (item.folder ?? src.folder) ? 'folder' : 'file',
        size: Number(src.size ?? item.size ?? 0),
        mtime: String(item.lastModifiedDateTime ?? src.lastModifiedDateTime ?? ''),
        mime: src.file?.mimeType,
        permissions: '',
        favorite: Boolean(item['@libre.graph.me.following'] ?? false),
        hidden: !!(item['@UI.Hidden'] ?? src['@UI.Hidden']),
        syncEnabled: item['@client.synchronize'],
        ...(sharedWith.length ? {sharedWith} : {}),
        ...(sharedBy.length ? {sharedBy} : {}),
        ...(sharedWith.length ? {shareTypes: [...new Set(sharedWith.map((s) => s.shareType))]} : {}),
    };
}
