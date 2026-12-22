import {useMemo, useState} from 'react';
import {addUserToGroup, fetchUsers, removeUserFromGroup} from '@plaatfm/core/commands/remote/user';
import {useServerUrl} from '@plaatfm/core/context/server';
import {useFormRequest} from '@/hooks/form_request';
import type {Group, User} from '@plaatfm/core/client/rest/types';

/**
 * The container state of the add-to-groups and remove-from-groups dialogs: the groups picked, and
 * the memberships changed for every selected user they apply to.
 */
export function useGroupMembershipForm(kind: 'add' | 'remove', users: User[], groups: Group[]) {
    const serverUrl = useServerUrl();
    const [selected, setSelected] = useState<Group[]>([]);
    const request = useFormRequest();

    const isMember = (user: User, group: Group) => !!user.memberOf?.some(({id}) => id === group.id);

    // Adding to several users offers every group; to one user, only those it is not already in.
    const available = useMemo(() => {
        if (kind === 'add') {
            return users.length > 1 ? groups : groups.filter((group) => !users.some((user) => isMember(user, group)));
        }
        return groups.filter((group) => users.some((user) => isMember(user, group)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, groups, users]);

    async function submit() {
        request.start();
        const requests: Promise<{error?: unknown}>[] = [];
        for (const group of selected) {
            for (const user of users) {
                if (!group.id || !user.id) continue;
                if (kind === 'add' && !isMember(user, group))
                    requests.push(addUserToGroup(serverUrl, group.id, user.id));
                if (kind === 'remove' && isMember(user, group)) {
                    requests.push(removeUserFromGroup(serverUrl, group.id, user.id));
                }
            }
        }
        const failed = (await Promise.all(requests)).find((result) => result.error);
        if (failed) return request.fail(failed.error);
        void fetchUsers(serverUrl);
        request.complete();
    }

    return {available, selected, setSelected, submit, saving: request.saving, error: request.error};
}
