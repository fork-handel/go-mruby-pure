import {useMemo} from 'react';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import AddToGroupsModal from '@/extensions/admin-settings/components/users/AddToGroupsModal';
import LoginModal from '@/extensions/admin-settings/components/users/LoginModal';
import RemoveFromGroupsModal from '@/extensions/admin-settings/components/users/RemoveFromGroupsModal';
import {toGroup, toUser} from '@/extensions/admin-settings/routes/admin-settings/users';
import {fetchUsers} from '@/actions/remote/user';
import {observeGroups} from '@/queries/servers/group';
import {observeAllUsers, observeCurrentUser} from '@/queries/servers/user';
import {useServerUrl} from '@/context/server';
import {showErrorMessage} from '@/store/messages_store';
import {navigateBack} from '@/utils/navigation';

import type {Database} from '@nozbe/watermelondb';
import type GroupModel from '@/database/models/server/group';
import type UserModel from '@/database/models/server/user';

export type UsersBatchKind = 'add' | 'remove' | 'login';

type Props = {
    userIds: string[];
    userModels: UserModel[];
    groupModels: GroupModel[];
    currentUser?: UserModel;
};

/**
 * Shared body of the add-to-groups / remove-from-groups / login dialog
 * routes: re-reads the selected users (and writable groups) from the
 * observed DB by id, since only ids travel in the route params.
 */
function UsersBatchDialogInner({kind, userIds, userModels, groupModels, currentUser}: Props & {kind: UsersBatchKind}) {
    const serverUrl = useServerUrl();
    const users = useMemo(
        () => userModels.map(toUser).filter((u) => !!u.id && userIds.includes(u.id)),
        [userModels, userIds],
    );
    const groups = useMemo(() => groupModels.map(toGroup), [groupModels]);
    const writableGroups = groups.filter((g: any) => !g.groupTypes?.includes('ReadOnly'));
    const close = () => void navigateBack();
    const refreshUsers = () => {
        if (serverUrl) void fetchUsers(serverUrl);
    };
    const onError = (error: unknown) =>
        showErrorMessage({
            title:
                kind === 'add'
                    ? 'Failed to add to groups'
                    : kind === 'remove'
                      ? 'Failed to remove from groups'
                      : 'Failed to update login',
            desc: (error as Error).message,
        });

    if (kind === 'add') {
        return (
            <AddToGroupsModal
                groups={writableGroups as any}
                users={users}
                onClose={close}
                onDone={() => refreshUsers()}
                onError={onError}
            />
        );
    }
    if (kind === 'remove') {
        return (
            <RemoveFromGroupsModal
                groups={writableGroups as any}
                users={users}
                onClose={close}
                onDone={() => refreshUsers()}
                onError={onError}
            />
        );
    }
    return (
        <LoginModal
            users={users}
            currentUserId={currentUser ? toUser(currentUser).id ?? '' : ''}
            onClose={close}
            onDone={() => refreshUsers()}
            onError={onError}
        />
    );
}

const enhance = withObservables([], ({database}: {database: Database}) => ({
    userModels: observeAllUsers(database),
    groupModels: observeGroups(database),
    currentUser: observeCurrentUser(database),
}));

const Enhanced = withDatabase(enhance(UsersBatchDialogInner));

export default function UsersBatchDialog({kind, userIds}: {kind: UsersBatchKind; userIds: string[]}) {
    return <Enhanced kind={kind} userIds={userIds} />;
}
