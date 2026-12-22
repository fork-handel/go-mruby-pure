import ErrorScreen from '@/components/ErrorScreen';
import {useMemo, useState} from 'react';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import type {User} from '@plaatfm/core/client/rest/types';
import AppTemplate from '@/screens/logged_in/admin-settings/AppTemplate';
import RequireAbility from '@/screens/logged_in/admin-settings/RequireAbility';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkSearchBar from '@plaatfm/ui/GtkSearchBar';
import AdminSideBar, {type AdminSideBarPanel} from '@/screens/logged_in/admin-settings/SideBar';
import ContextMenuOverlay from '@/screens/logged_in/admin-settings/ContextMenuOverlay';
import ContextActions from '@/screens/logged_in/admin-settings/users/ContextActions';
import DetailsPanel from '@/screens/logged_in/admin-settings/users/sidebar/DetailsPanel';
import EditPanel from '@/screens/logged_in/admin-settings/users/sidebar/EditPanel';
import UsersList from '@/screens/logged_in/admin-settings/users/UsersList';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import {confirm} from '@plaatfm/core/utils/dialogs_store';
import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';
import {showErrorMessage} from '@plaatfm/core/store/messages_store';
import {fetchApplications} from '@plaatfm/core/commands/remote/application';
import {fetchGroups} from '@plaatfm/core/commands/remote/group';
import {deleteUser, fetchUsers} from '@plaatfm/core/commands/remote/user';
import {observeAllUsers, observeCurrentUser} from '@plaatfm/core/queries/servers/user';
import {observeAllApplications} from '@plaatfm/core/queries/servers/application';
import {observeGroups} from '@plaatfm/core/queries/servers/group';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

import type {Database} from '@nozbe/watermelondb';
import type ApplicationModel from '@plaatfm/core/database/models/server/application';
import type GroupModel from '@plaatfm/core/database/models/server/group';
import type UserModel from '@plaatfm/core/database/models/server/user';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

type Props = {
    userModels: UserModel[];
    applicationModels: ApplicationModel[];
    groupModels: GroupModel[];
    currentUser?: UserModel;
};

export function toUser(u: UserModel): User {
    const raw = safeParseJSON<Record<string, any>>(u.rawJson) ?? {};
    return {
        ...raw,
        id: u.remoteId || raw.id || u.id,
        displayName: u.displayName ?? raw.displayName ?? '',
        givenName: u.givenName ?? raw.givenName,
        surname: u.surname ?? raw.surname,
        mail: u.mail ?? raw.mail,
        onPremisesSamAccountName: u.onPremisesSamAccountName ?? raw.onPremisesSamAccountName,
        userType: u.userType ?? raw.userType,
        accountEnabled: u.accountEnabled ?? raw.accountEnabled,
        preferredLanguage: u.preferredLanguage ?? raw.preferredLanguage,
        appRoleAssignments: (u.appRoleAssignments as User['appRoleAssignments']) ?? raw.appRoleAssignments,
        drive: (u.drive as User['drive']) ?? raw.drive,
        identities: (u.identities as User['identities']) ?? raw.identities,
        memberOf: (u.memberOf as User['memberOf']) ?? raw.memberOf,
        passwordProfile: (u.passwordProfile as User['passwordProfile']) ?? raw.passwordProfile,
        signInActivity: (u.signInActivity as User['signInActivity']) ?? raw.signInActivity,
    } as User;
}

export function toGroup(g: GroupModel) {
    return {
        id: g.id,
        description: g.description,
        displayName: g.displayName,
        groupTypes: g.groupTypes,
        members: g.members as unknown as any,
        'members@odata.bind': g.membersOdataBind,
    };
}

function toApplication(a: ApplicationModel) {
    const raw = safeParseJSON<Record<string, any>>(a.rawJson) ?? {};
    return {
        ...raw,
        id: a.applicationId || raw.id || a.id,
        appRoles: (a.appRoles as any[]) ?? raw.appRoles ?? [],
        displayName: a.displayName ?? raw.displayName,
    };
}

/** Users.vue: the user list, its selection and the details/edit sidebar. */
function AdminUsers({userModels, applicationModels, groupModels, currentUser}: Props) {
    const serverUrl = useServerUrl();
    const users = useMemo(() => userModels.map(toUser), [userModels]);
    const applications = useMemo(() => applicationModels.map(toApplication), [applicationModels]);
    const groups = useMemo(() => groupModels.map(toGroup), [groupModels]);
    const me = currentUser ? toUser(currentUser) : undefined;
    const [isLoading, setIsLoading] = useState(!users.length);
    const [error, setError] = useState<unknown>();

    const refreshUsers = async () => {
        const result = await fetchUsers(serverUrl);
        if ('error' in result) setError(result.error);
    };

    useDidMount(() => {
        Promise.all([fetchUsers(serverUrl), fetchApplications(serverUrl), fetchGroups(serverUrl)])
            .then((results) => {
                const failed = results.find((r) => r && 'error' in r && r.error);
                if (failed && 'error' in failed) setError(failed.error);
            })
            .finally(() => setIsLoading(false));
    });

    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarPanel, setSidebarPanel] = useState('DetailsPanel');
    const [actionsFor, setActionsFor] = useState<User | null>(null);
    const [filter, setFilter] = useState('');

    // Roles come from the app roles of the OpenCloud application, as in web.
    const roles = applications
        .flatMap((app: any) => app.appRoles ?? [])
        .map((r: any) => ({
            id: r.id ?? '',
            displayName: r.displayName ?? r.id ?? '',
        }));
    const writableGroups = groups.filter((g: any) => !g.groupTypes?.includes('ReadOnly'));
    const selectedUsers = users.filter((u): u is User & {id: string} => !!u.id && selectedIds.includes(u.id));

    function select(ids: string[]) {
        setSelectedIds(ids);
        setSidebarOpen(ids.length > 0);
    }

    function toggle(id?: string) {
        if (!id) return;
        select(selectedIds.includes(id) ? selectedIds.filter((i) => i !== id) : [...selectedIds, id]);
    }

    async function handleDelete(items: User[]) {
        const ok = await confirm(
            items.length === 1 ? `Delete user "${items[0].displayName}"?` : `Delete ${items.length} users?`,
        );
        if (!ok) return;
        try {
            for (const u of items) {
                if (!u.id) continue;
                const result = await deleteUser(serverUrl, u.id);
                if ('error' in result) throw result.error;
            }
            await refreshUsers();
            select([]);
        } catch (e) {
            showErrorMessage({title: 'Failed to delete user(s)', desc: (e as Error).message});
        }
    }

    if (error) {
        return <ErrorScreen error={error} />;
    }

    const panels: AdminSideBarPanel[] = [
        {
            id: 'DetailsPanel',
            label: 'Details',
            isRoot: true,
            render: () => <DetailsPanel users={selectedUsers} roles={roles} user={selectedUsers[0]} />,
        },
        ...(selectedUsers.length === 1
            ? [
                  {
                      id: 'EditPanel',
                      label: 'Edit user',
                      icon: 'pencil' as const,
                      render: () => (
                          <EditPanel
                              user={selectedUsers[0]}
                              roles={roles}
                              groups={groups as any}
                              applicationId={(applications[0] as any)?.id ?? ''}
                              currentUserId={me?.id ?? ''}
                              onSaved={() => {
                                  void refreshUsers();
                                  select(selectedIds);
                              }}
                              onError={(e) =>
                                  showErrorMessage({title: 'Failed to save user', desc: (e as Error).message})
                              }
                          />
                      ),
                  },
              ]
            : []),
    ];

    const actionItems =
        actionsFor?.id && selectedIds.includes(actionsFor.id as string) && selectedUsers.length > 1
            ? selectedUsers
            : actionsFor
              ? [actionsFor]
              : [];

    return (
        <AppTemplate
            showBatchActions={selectedIds.length > 0}
            selectedCount={selectedIds.length}
            onClearSelection={() => select([])}
            batchActions={
                <GtkBox className='flex-row items-center gap-1'>
                    <GtkButton
                        accessibilityRole='button'
                        testID='Add to groups'
                        onPress={() => navigateToScreen(Screens.ADD_TO_GROUPS, {userIds: selectedIds})}
                        className='p-2'
                    >
                        <GtkLabel className=''>Add to groups</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        accessibilityRole='button'
                        testID='Remove from groups'
                        onPress={() => navigateToScreen(Screens.REMOVE_FROM_GROUPS, {userIds: selectedIds})}
                        className='p-2'
                    >
                        <GtkLabel className=''>Remove from groups</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        accessibilityRole='button'
                        testID='Login'
                        onPress={() => navigateToScreen(Screens.LOGIN_USERS, {userIds: selectedIds})}
                        className='p-2'
                    >
                        <GtkLabel className=''>Login</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        accessibilityRole='button'
                        testID='Delete'
                        onPress={() => void handleDelete(selectedUsers)}
                        className='p-2'
                    >
                        <GtkLabel className=''>Delete</GtkLabel>
                    </GtkButton>
                </GtkBox>
            }
            sideBar={
                sidebarOpen && selectedUsers.length > 0 ? (
                    <AdminSideBar
                        header={
                            selectedUsers.length === 1 ? (
                                <GtkBox className='flex-row items-center gap-2'>
                                    <AdwAvatar name={selectedUsers[0].displayName} size={24} />
                                    <GtkLabel numberOfLines={1} className='min-w-0 flex-1'>
                                        {selectedUsers[0].displayName}
                                    </GtkLabel>
                                </GtkBox>
                            ) : undefined
                        }
                        panels={panels}
                        activePanelId={sidebarPanel}
                        onSelectPanel={setSidebarPanel}
                        onClose={() => setSidebarOpen(false)}
                    />
                ) : undefined
            }
        >
            {isLoading ? (
                <GtkBox className='flex-1 items-center justify-center'>
                    <AdwSpinner />
                </GtkBox>
            ) : (
                <UsersList
                    users={users}
                    roles={roles}
                    selectedIds={selectedIds}
                    onToggleSelect={(user) => toggle(user.id)}
                    onToggleAll={() =>
                        select(
                            selectedIds.length === users.length
                                ? []
                                : users.map((u) => u.id).filter((id): id is string => typeof id === 'string'),
                        )
                    }
                    onShowDetails={(user) => {
                        if (user.id) select([user.id]);
                        setSidebarPanel('DetailsPanel');
                    }}
                    onEdit={(user) => {
                        if (user.id) select([user.id]);
                        setSidebarPanel('EditPanel');
                    }}
                    onOpenContextActions={(user) => setActionsFor(user)}
                />
            )}

            <ContextMenuOverlay visible={!!actionsFor} onClose={() => setActionsFor(null)}>
                <ContextActions
                    items={actionItems}
                    onShowDetails={(items) => {
                        select(items.map((u) => u.id).filter((id): id is string => typeof id === 'string'));
                        setSidebarPanel('DetailsPanel');
                        setActionsFor(null);
                    }}
                    onEdit={(items) => {
                        select(items.map((u) => u.id).filter((id): id is string => typeof id === 'string'));
                        setSidebarPanel('EditPanel');
                        setActionsFor(null);
                    }}
                    onDelete={(items) => {
                        setActionsFor(null);
                        void handleDelete(items);
                    }}
                />
            </ContextMenuOverlay>
        </AppTemplate>
    );
}

const enhance = withObservables([], ({database}: {database: Database}) => ({
    userModels: observeAllUsers(database),
    applicationModels: observeAllApplications(database),
    groupModels: observeGroups(database),
    currentUser: observeCurrentUser(database),
}));

const AdminUsersObserved = withDatabase(enhance(AdminUsers));

export default function Guarded() {
    return (
        <RequireAbility action='read-all' subject='Account'>
            <AdminUsersObserved />
        </RequireAbility>
    );
}
