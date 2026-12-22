import type {Resource} from '@plaatfm/core/client/rest/webdav';

/** OpenCloud permission letters, see DavPermission in web-client. */
export const Permission = {
    Deletable: 'D',
    Renameable: 'N',
    Moveable: 'V',
    Updateable: 'NV',
    FileUpdateable: 'W',
    FolderCreateable: 'CK',
} as const;

/** web-client's `canEditTags()` on a plain resource. */
export const canEditTags = (resource: Resource) =>
    [Permission.Updateable, Permission.FileUpdateable, Permission.FolderCreateable].some((letter) =>
        resource.permissions.includes(letter),
    );

export const can = (resource: Resource, permission: string) => resource.permissions.includes(permission);

/**
 * web-client's `canCreate()` on the open folder: the create-new entries are offered only where the
 * folder is createable. Absent letters (no folder resolved yet, or a view that publishes none) do
 * not hide creation — an unresolved folder must not blank the menu, and the server still refuses a
 * genuinely read-only one.
 */
export const canCreatePermissions = (permissions?: string) =>
    permissions === undefined || permissions.includes(Permission.FolderCreateable);
