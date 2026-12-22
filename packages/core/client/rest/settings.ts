import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';

export type SettingsBundle = {
    id: string;
    name: string;
    displayName?: string;
};

export type RoleAssignment = {
    id: string;
    accountUuid: string;
    roleId: string;
};

export interface ClientSettingsMix {
    listRoles: () => Promise<SettingsBundle[]>;
    listAssignments: (accountUuid: string) => Promise<RoleAssignment[]>;
    assignRole: (accountUuid: string, roleId: string) => Promise<RoleAssignment>;
    listPermissionNames: (accountUuid: string) => Promise<string[]>;
}

const ClientSettings = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        listRoles = async () => {
            const {bundles = []} = await this.post<{bundles: SettingsBundle[]}>(this.getSettingsUrl('roles-list'), {
                body: {},
            });
            return bundles;
        };

        listAssignments = async (accountUuid: string) => {
            const {assignments = []} = await this.post<{assignments: RoleAssignment[]}>(
                this.getSettingsUrl('assignments-list'),
                {body: {account_uuid: accountUuid}},
            );
            return assignments;
        };

        assignRole = async (accountUuid: string, roleId: string) => {
            const {assignment} = await this.post<{assignment: RoleAssignment}>(this.getSettingsUrl('assignments-add'), {
                body: {account_uuid: accountUuid, role_id: roleId},
            });
            return assignment;
        };

        listPermissionNames = async (accountUuid: string) => {
            const {permissions = []} = await this.post<{permissions: string[]}>(
                this.getSettingsUrl('permissions-list'),
                {body: {account_uuid: accountUuid}},
            );
            return permissions;
        };
    };

export default ClientSettings;
