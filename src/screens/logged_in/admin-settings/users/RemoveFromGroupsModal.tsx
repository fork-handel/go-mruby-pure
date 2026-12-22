import {useMemo, useState} from 'react';
import {fetchUserById, removeUserFromGroup} from '@/commands/remote/user';
import {useServerUrl} from '@/context/server';
import type {Group, User} from '@/api/rest/types';
import GroupSelect from '@/components/logged_in/admin-settings/users/GroupSelect';
import {ModalCard} from '@/components/logged_in/admin-settings/users/CreateUserModal';

/** RemoveFromGroupsModal.vue. */
export default function RemoveFromGroupsModal({
    groups,
    users,
    onClose,
    onDone,
    onError,
}: {
    groups: Group[];
    users: User[];
    onClose: () => void;
    onDone: (updatedUsers: User[]) => void;
    onError: (error: unknown) => void;
}) {
    const serverUrl = useServerUrl();
    const [selected, setSelected] = useState<Group[]>([]);
    const [submitting, setSubmitting] = useState(false);

    const availableGroups = useMemo(
        () => groups.filter((group) => users.some((user) => user.memberOf?.some(({id}) => id === group.id))),
        [groups, users],
    );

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
                    if (user.memberOf?.some((g) => g.id === group.id)) {
                        requests.push(removeUserFromGroup(serverUrl, group.id, user.id));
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
            title='Remove from groups'
            confirmLabel='Remove'
            onClose={close}
            onConfirm={confirm}
            confirmTestID='Remove'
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
