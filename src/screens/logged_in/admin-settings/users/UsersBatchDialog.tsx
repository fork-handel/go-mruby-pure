import {useMemo, type ReactNode} from 'react';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {toGroup, toUser} from '@/app/(logged_in)/(home)/admin-settings/users';
import {observeGroups} from '@plaatfm/core/queries/servers/group';
import {observeAllUsers, observeCurrentUser} from '@plaatfm/core/queries/servers/user';

import type {Database} from '@nozbe/watermelondb';
import type GroupModel from '@plaatfm/core/database/models/server/group';
import type UserModel from '@plaatfm/core/database/models/server/user';
import type {Group, User} from '@plaatfm/core/client/rest/types';

export type UsersBatchData = {
    /** The selected users, re-read from the database by id. */
    users: User[];
    /** The groups a user can be added to or removed from. */
    groups: Group[];
    currentUserId: string;
};

type Props = {
    userIds: string[];
    userModels: UserModel[];
    groupModels: GroupModel[];
    currentUser?: UserModel;
    children: (data: UsersBatchData) => ReactNode;
};

/**
 * The connector of the batch-user dialogs (add to groups, remove from groups, login): only ids
 * travel in the route params, so this re-reads the selected users and the writable groups from the
 * observed database and hands them to the route's container.
 */
function UsersBatchDialogInner({userIds, userModels, groupModels, currentUser, children}: Props) {
    const users = useMemo(
        () => userModels.map(toUser).filter((u) => !!u.id && userIds.includes(u.id)),
        [userModels, userIds],
    );
    const groups = useMemo(
        () => groupModels.map(toGroup).filter((g) => !g.groupTypes?.includes('ReadOnly')),
        [groupModels],
    );
    return <>{children({users, groups, currentUserId: currentUser ? (toUser(currentUser).id ?? '') : ''})}</>;
}

const enhance = withObservables([], ({database}: {database: Database}) => ({
    userModels: observeAllUsers(database),
    groupModels: observeGroups(database),
    currentUser: observeCurrentUser(database),
}));

const Enhanced = withDatabase(enhance(UsersBatchDialogInner));

export default function UsersBatchDialog({
    userIds,
    children,
}: {
    userIds: string[];
    children: (data: UsersBatchData) => ReactNode;
}) {
    return <Enhanced userIds={userIds}>{children}</Enhanced>;
}
