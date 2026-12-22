import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';
import type {Group, User} from '@plaatfm/core/client/rest/types';

export interface ClientGroupsMix {
    listGroups: (search?: string) => Promise<Group[]>;
    getGroup: (id: string) => Promise<Group>;
    createGroup: (group: {displayName: string}) => Promise<Group>;
    updateGroup: (id: string, patch: Partial<Group>) => Promise<void>;
    deleteGroup: (id: string) => Promise<any>;
    listGroupMembers: (id: string) => Promise<User[]>;
    addGroupMember: (groupId: string, userId: string) => Promise<any>;
    removeGroupMember: (groupId: string, userId: string) => Promise<any>;
}

const ClientGroups = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        listGroups = async (search?: string) => {
            const url = search
                ? `${this.getGraphUrl('/v1.0/groups')}?$search=${encodeURIComponent(`"${search}"`)}`
                : this.getGraphUrl('/v1.0/groups');
            const {value = []} = await this.get<{value: Group[]}>(url);
            return value;
        };

        getGroup = async (id: string) => {
            return this.get<Group>(this.getGraphUrl(`/v1.0/groups/${encodeURIComponent(id)}`));
        };

        createGroup = async (group: {displayName: string}) => {
            return this.post<Group>(this.getGraphUrl('/v1.0/groups'), {body: group});
        };

        updateGroup = async (id: string, patch: Partial<Group>) => {
            await this.patch<void>(this.getGraphUrl(`/v1.0/groups/${encodeURIComponent(id)}`), {body: patch});
        };

        deleteGroup = async (id: string) => {
            return this.doFetch(this.getGraphUrl(`/v1.0/groups/${encodeURIComponent(id)}`), {method: 'delete'});
        };

        listGroupMembers = async (id: string) => {
            // Unlike /groups, the members endpoint returns a bare array,
            // not a {value} envelope (verified against the live API).
            const data = await this.get<User[] | {value?: User[]}>(
                this.getGraphUrl(`/v1.0/groups/${encodeURIComponent(id)}/members`),
            );
            return Array.isArray(data) ? data : (data?.value ?? []);
        };

        addGroupMember = async (groupId: string, userId: string) => {
            return this.doFetch(this.getGraphUrl(`/v1.0/groups/${encodeURIComponent(groupId)}/members/$ref`), {
                method: 'post',
                body: {'@odata.id': this.getGraphUrl(`/v1.0/users/${encodeURIComponent(userId)}`)},
            });
        };

        removeGroupMember = async (groupId: string, userId: string) => {
            return this.doFetch(
                this.getGraphUrl(
                    `/v1.0/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(userId)}/$ref`,
                ),
                {method: 'delete'},
            );
        };
    };

export default ClientGroups;
