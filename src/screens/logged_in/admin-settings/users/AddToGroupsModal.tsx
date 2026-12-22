import {useMemo, useState} from 'react';
import {addUserToGroup, fetchUserById} from '@/commands/remote/user';
import {useServerUrl} from '@/context/server';
import type {Group, User} from '@/api/rest/types';
import GroupSelect from '@/components/logged_in/admin-settings/users/GroupSelect';
import {ModalCard} from '@/components/logged_in/admin-settings/users/CreateUserModal';

/** AddToGroupsModal.vue. */
export default function AddToGroupsModal({
    groups,
    users,
    onClose,
    onDone,
    onError,
}: {
    groups: Group[];
    users: User[];
    onClose: () => void;
    /** Refetched users after the group assignments landed, to replace in the caller's list. */
    onDone: (updatedUsers: User[]) => void;
    onError: (error: unknown) => void;
}) {
    const serverUrl = useServerUrl();
    const [selected, setSelected] = useState<Group[]>([]);
    const [submitting, setSubmitting] = useState(false);

    const availableGroups = useMemo(() => {
        if (users.length > 1) return groups;
        return groups.filter((group) => !users.some((user) => user.memberOf?.some(({id}) => id === group.id)));
    }, [groups, users]);

    function close() {
        setSelected([]);
        onClose();
    }

    async function confirm() {
        setSubmitting(true);
        try {
            const usersToFetch = new Set<string>();
            const requests: Promise<{error?: unknown}>[] = [];
            for (const group of selected) {
                for (const user of users) {
                    if (!group.id || !user.id) continue;
                    if (!user.memberOf?.some((g) => g.id === group.id)) {
                        requests.push(addUserToGroup(serverUrl, group.id, user.id));
                        usersToFetch.add(user.id);
                    }
                }
            }
            const results = await Promise.all(requests);
            const failed = results.find((r) => r.error);
            if (failed) throw failed.error;
            const fetched = await Promise.all([...usersToFetch].map((id) => fetchUserById(serverUrl, id)));
            const updated = fetched.map((r) => r.user).filter((u): u is NonNullable<typeof u> => !!u) as User[];
            onDone(updated);
            close();
        } catch (error) {
            onError(error);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <ModalCard
            title='Add to groups'
            confirmLabel='Add'
            onClose={close}
            onConfirm={confirm}
            confirmTestID='Add'
            confirmDisabled={submitting || selected.length === 0}
        >
            <GroupSelect
                selectedGroups={selected}
                groupOptions={availableGroups}
                onSelectedOptionChange={setSelected}
            />
        </ModalCard>
    );
}
