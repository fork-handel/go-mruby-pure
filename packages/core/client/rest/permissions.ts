import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';
import type {LinkType, Permission, UnifiedRoleDefinition} from '@plaatfm/core/client/rest/types';

/**
 * Graph permissions for a drive root or a drive item, ported from
 * opencloud-web's `web-client/src/graph/permissions`. The drive root and an
 * item are the same API with a different path, so `itemId` is optional: omit
 * it for the space root.
 */
export interface ClientPermissionsMix {
    listPermissions: (driveId: string, itemId?: string) => Promise<Permission[]>;
    listPermissionsAndRoles: (
        driveId: string,
        itemId?: string,
    ) => Promise<{permissions: Permission[]; roles: UnifiedRoleDefinition[]}>;
    getPermission: (driveId: string, itemId: string | undefined, permissionId: string) => Promise<Permission>;
    getRoleDefinitions: () => Promise<UnifiedRoleDefinition[]>;
    invite: (
        driveId: string,
        itemId: string | undefined,
        recipients: {objectId: string; '@libre.graph.recipient.type': 'user' | 'group'}[],
        roles: string[],
        expirationDateTime?: string,
    ) => Promise<Permission[]>;
    updatePermission: (
        driveId: string,
        itemId: string | undefined,
        permissionId: string,
        patch: Partial<Pick<Permission, 'roles'>> & {
            expirationDateTime?: string | null;
            link?: {type?: string; '@libre.graph.displayName'?: string};
        },
    ) => Promise<Permission>;
    deletePermission: (driveId: string, itemId: string | undefined, permissionId: string) => Promise<any>;
    createLink: (
        driveId: string,
        itemId: string | undefined,
        options: {type: LinkType; displayName?: string; password?: string; expirationDateTime?: string},
    ) => Promise<Permission>;
    setLinkPassword: (
        driveId: string,
        itemId: string | undefined,
        permissionId: string,
        password: string,
    ) => Promise<Permission>;
}

const itemPath = (driveId: string, itemId?: string) =>
    itemId ? `/v1beta1/drives/${driveId}/items/${itemId}` : `/v1beta1/drives/${driveId}/root`;

const ClientPermissions = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        listPermissions = async (driveId: string, itemId?: string) => {
            const {value = []} = await this.get<{value: Permission[]}>(
                this.getGraphUrl(`${itemPath(driveId, itemId)}/permissions`),
            );
            return value;
        };

        // The collection also carries the roles the server allows for this
        // resource (`@libre.graph.permissions.roles.allowedValues`) — the
        // only roles an invite may use here. Upstream's invite form offers
        // exactly those (useLoadShares), because the all-roles catalogue's
        // first entry need not apply to this resource (a file role invited
        // to a space root is refused with "role not applicable").
        listPermissionsAndRoles = async (driveId: string, itemId?: string) => {
            const data = await this.get<{
                value?: Permission[];
                '@libre.graph.permissions.roles.allowedValues'?: UnifiedRoleDefinition[];
            }>(this.getGraphUrl(`${itemPath(driveId, itemId)}/permissions`));
            return {
                permissions: data?.value ?? [],
                roles: data?.['@libre.graph.permissions.roles.allowedValues'] ?? [],
            };
        };

        getPermission = async (driveId: string, itemId: string | undefined, permissionId: string) => {
            return this.get<Permission>(this.getGraphUrl(`${itemPath(driveId, itemId)}/permissions/${permissionId}`));
        };

        getRoleDefinitions = async () => {
            return this.get<UnifiedRoleDefinition[]>(
                this.getGraphUrl('/v1beta1/roleManagement/permissions/roleDefinitions'),
            );
        };

        invite = async (
            driveId: string,
            itemId: string | undefined,
            recipients: {objectId: string; '@libre.graph.recipient.type': 'user' | 'group'}[],
            roles: string[],
            expirationDateTime?: string,
        ) => {
            const {value = []} = await this.post<{value: Permission[]}>(
                this.getGraphUrl(`${itemPath(driveId, itemId)}/invite`),
                {
                    body: {recipients, roles, expirationDateTime},
                },
            );
            return value;
        };

        updatePermission = async (
            driveId: string,
            itemId: string | undefined,
            permissionId: string,
            patch: Partial<Pick<Permission, 'roles'>> & {
                expirationDateTime?: string | null;
                link?: {type?: string; '@libre.graph.displayName'?: string};
            },
        ) => {
            return this.patch<Permission>(
                this.getGraphUrl(`${itemPath(driveId, itemId)}/permissions/${permissionId}`),
                {body: patch},
            );
        };

        deletePermission = async (driveId: string, itemId: string | undefined, permissionId: string) => {
            return this.doFetch(this.getGraphUrl(`${itemPath(driveId, itemId)}/permissions/${permissionId}`), {
                method: 'delete',
            });
        };

        createLink = async (
            driveId: string,
            itemId: string | undefined,
            options: {type: LinkType; displayName?: string; password?: string; expirationDateTime?: string},
        ) => {
            return this.post<Permission>(this.getGraphUrl(`${itemPath(driveId, itemId)}/createLink`), {body: options});
        };

        setLinkPassword = async (
            driveId: string,
            itemId: string | undefined,
            permissionId: string,
            password: string,
        ) => {
            return this.post<Permission>(
                this.getGraphUrl(`${itemPath(driveId, itemId)}/permissions/${permissionId}/setPassword`),
                {
                    body: {password},
                },
            );
        };
    };

export default ClientPermissions;
