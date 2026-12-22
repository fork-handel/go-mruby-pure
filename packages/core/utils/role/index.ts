import type RoleModel from '@plaatfm/core/database/models/server/role';

/**
 * Port of mattermost-mobile's `app/utils/role/index.ts`: a permission is held
 * when any of the account's roles grants it.
 */
export function hasPermission(roles: RoleModel[], permission: string) {
    const permissions = new Set<string>();
    for (const role of roles) {
        role.permissions.forEach(permissions.add, permissions);
    }

    return permissions.has(permission);
}
