import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';
import type {User} from '@plaatfm/core/client/rest/types';

export interface ClientUsersMix {
    getMe: () => Promise<User>;
    listUsers: (search?: string) => Promise<User[]>;
    getUser: (id: string) => Promise<User>;
    createUser: (user: {
        onPremisesSamAccountName: string;
        displayName: string;
        mail: string;
        passwordProfile: {password: string};
    }) => Promise<User>;
    updateUser: (id: string, patch: Partial<User> & Record<string, unknown>) => Promise<User>;
    deleteUser: (id: string) => Promise<any>;
    updateMe: (data: Record<string, unknown>) => Promise<User>;
    changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<any>;
    exportPersonalData: (userId: string, destination?: string) => Promise<any>;
    createUserAppRoleAssignment: (
        userId: string,
        assignment: {appRoleId: string; resourceId: string},
    ) => Promise<unknown>;
    sendActivityNotification: (userId: string, notification: Record<string, unknown>) => Promise<any>;
    // OpenCloud does not expose Mattermost-style sessions or password auth.
    logout: () => Promise<void>;
    getSessions: (userId: string) => Promise<any[]>;
}

const ClientUsers = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getMe = async () => {
            return this.get<User>(this.getGraphUrl('/v1.0/me'));
        };

        listUsers = async (search?: string) => {
            const url = search
                ? `${this.getGraphUrl('/v1.0/users')}?$search=${encodeURIComponent(`"${search}"`)}&$expand=appRoleAssignments,memberOf`
                : `${this.getGraphUrl('/v1.0/users')}?$expand=appRoleAssignments,memberOf`;
            const {value = []} = await this.get<{value: User[]}>(url);
            return value;
        };

        getUser = async (id: string) => {
            return this.get<User>(
                this.getGraphUrl(`/v1.0/users/${encodeURIComponent(id)}?$expand=appRoleAssignments,memberOf`),
            );
        };

        createUser = async (user: {
            onPremisesSamAccountName: string;
            displayName: string;
            mail: string;
            passwordProfile: {password: string};
        }) => {
            return this.post<User>(this.getGraphUrl('/v1.0/users'), {body: user});
        };

        updateUser = async (id: string, patch: Partial<User> & Record<string, unknown>) => {
            return this.patch<User>(this.getGraphUrl(`/v1.0/users/${encodeURIComponent(id)}`), {body: patch});
        };

        deleteUser = async (id: string) => {
            return this.doFetch(this.getGraphUrl(`/v1.0/users/${encodeURIComponent(id)}`), {method: 'delete'});
        };

        updateMe = async (data: Record<string, unknown>) => {
            return this.patch<User>(this.getGraphUrl('/v1.0/me'), {body: data});
        };

        changeOwnPassword = async (currentPassword: string, newPassword: string) => {
            return this.doFetch(this.getGraphUrl('/v1.0/me/changePassword'), {
                method: 'post',
                body: {currentPassword, newPassword},
            });
        };

        exportPersonalData = async (userId: string, destination?: string) => {
            return this.doFetch(this.getGraphUrl(`/v1.0/users/${encodeURIComponent(userId)}/exportPersonalData`), {
                method: 'post',
                body: destination ? {storageLocation: destination} : {},
            });
        };

        createUserAppRoleAssignment = async (
            userId: string,
            {appRoleId, resourceId}: {appRoleId: string; resourceId: string},
        ) => {
            return this.post<unknown>(
                this.getGraphUrl(`/v1.0/users/${encodeURIComponent(userId)}/appRoleAssignments`),
                {
                    body: {appRoleId, resourceId, principalId: userId},
                },
            );
        };

        sendActivityNotification = async (userId: string, notification: Record<string, unknown>) => {
            return this.doFetch(
                this.getGraphUrl(`/v1.0/users/${encodeURIComponent(userId)}/teamwork/sendActivityNotification`),
                {method: 'post', body: notification},
            );
        };

        // OpenCloud auth is OIDC (spec 02); no Mattermost session/password endpoints.
        logout = async () => undefined;
        getSessions = async (_userId: string) => [];
    };

export default ClientUsers;
