import ErrorScreen from '@/components/ErrorScreen';
import {useMemo, useState} from 'react';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import type {Group, User} from '@plaatfm/core/client/rest/types';
import AppTemplate from '@/screens/logged_in/admin-settings/AppTemplate';
import RequireAbility from '@/screens/logged_in/admin-settings/RequireAbility';
import ContextMenuOverlay from '@/screens/logged_in/admin-settings/ContextMenuOverlay';
import ContextActions from '@/screens/logged_in/admin-settings/groups/ContextActions';
import GroupsList from '@/screens/logged_in/admin-settings/groups/GroupsList';
import DetailsPanel from '@/screens/logged_in/admin-settings/groups/sidebar/DetailsPanel';
import MembersPanel from '@/screens/logged_in/admin-settings/groups/sidebar/MembersPanel';
import AdminSideBar, {type AdminSideBarPanel} from '@/screens/logged_in/admin-settings/SideBar';
import {confirm} from '@plaatfm/core/utils/dialogs_store';
import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';
import {showErrorMessage} from '@plaatfm/core/store/messages_store';
import {deleteGroup, fetchGroupMembers, fetchGroups} from '@plaatfm/core/commands/remote/group';
import {observeGroups} from '@plaatfm/core/queries/servers/group';
import {observeGroupMembers} from '@plaatfm/core/queries/servers/user';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

import type {Database} from '@nozbe/watermelondb';
import type GroupModel from '@plaatfm/core/database/models/server/group';
import type UserModel from '@plaatfm/core/database/models/server/user';

type Props = {
    groupModels: GroupModel[];
};

function toGroup(g: GroupModel): Group {
    return {
        id: g.id,
        description: g.description,
        displayName: g.displayName,
        groupTypes: g.groupTypes,
        members: g.members as unknown as Group['members'],
        'members@odata.bind': g.membersOdataBind,
    };
}

function GroupMembersPanel({
    memberModels,
    filterTerm,
    onFilterChange,
}: {
    memberModels: UserModel[];
    filterTerm: string;
    onFilterChange: (term: string) => void;
}) {
    const members = memberModels.map(
        (m) =>
            ({
                id: m.id,
                displayName: m.displayName,
                mail: m.mail,
                onPremisesSamAccountName: m.onPremisesSamAccountName,
            }) as unknown as User,
    );
    return <MembersPanel members={members} filterTerm={filterTerm} onFilterChange={onFilterChange} />;
}

const enhanceMembers = withObservables(['groupId'], ({database, groupId}: {database: Database; groupId: string}) => ({
    memberModels: observeGroupMembers(database, groupId),
}));

const ConnectedGroupMembersPanel = withDatabase(enhanceMembers(GroupMembersPanel));

/** Groups.vue: the group list, its selection and the details/edit/members sidebar. */
function AdminGroups({groupModels}: Props) {
    const serverUrl = useServerUrl();
    const groups = useMemo(() => groupModels.map(toGroup), [groupModels]);
    const [loading, setLoading] = useState(!groups.length);
    const [error, setError] = useState<unknown>();

    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarPanel, setSidebarPanel] = useState('DetailsPanel');
    const [actionsFor, setActionsFor] = useState<Group | null>(null);
    const [memberFilter, setMemberFilter] = useState('');
    // Members are observed from the database (observeGroupMembers joins the
    // membership + user rows fetchGroupMembers syncs); selection only fires
    // the sync trigger below.

    const selectedGroups = groups.filter((g: Group) => !!g.id && selectedIds.includes(g.id));
    const single = selectedGroups.length === 1 ? selectedGroups[0] : undefined;

    useDidMount(() => {
        fetchGroups(serverUrl)
            .then((result) => {
                if ('error' in result) {
                    setError(result.error);
                }
            })
            .finally(() => setLoading(false));
    });

    async function syncMembers(groupId: string) {
        const result = await fetchGroupMembers(serverUrl, groupId);
        if ('error' in result) {
            showErrorMessage({title: 'Failed to load members', desc: String(result.error)});
        }
    }

    function select(ids: string[]) {
        setSelectedIds(ids);
        setSidebarOpen(ids.length > 0);
        const nextSingle = ids.length === 1 ? groups.find((g) => g.id === ids[0]) : undefined;
        if (nextSingle?.id) {
            void syncMembers(nextSingle.id);
        }
    }

    const toggle = (id?: string) => {
        if (!id) return;
        select(selectedIds.includes(id) ? selectedIds.filter((i) => i !== id) : [...selectedIds, id]);
    };

    async function handleDelete(items: Group[]) {
        const ok = await confirm(
            items.length === 1 ? `Delete group "${items[0].displayName}"?` : `Delete ${items.length} groups?`,
        );
        if (!ok) return;
        try {
            for (const g of items) {
                if (!g.id) continue;
                const result = await deleteGroup(serverUrl, g.id);
                if ('error' in result) {
                    throw result.error;
                }
            }
            select([]);
        } catch (e) {
            showErrorMessage({title: 'Failed to delete group(s)', desc: (e as Error).message});
        }
    }

    function showEdit(group: Group) {
        if (!group.id || group.groupTypes?.includes('ReadOnly')) return;
        navigateToScreen(Screens.EDIT_GROUP, {groupId: group.id});
    }

    if (error && !groups.length) {
        return <ErrorScreen error={error} />;
    }

    const panels: AdminSideBarPanel[] = [
        {id: 'DetailsPanel', label: 'Details', isRoot: true, render: () => <DetailsPanel groups={selectedGroups} />},
        ...(single
            ? [
                  {
                      id: 'GroupMembers',
                      label: 'Members',
                      icon: 'users' as const,
                      render: () => (
                          <ConnectedGroupMembersPanel
                              groupId={single.id}
                              filterTerm={memberFilter}
                              onFilterChange={setMemberFilter}
                          />
                      ),
                  },
              ]
            : []),
    ];

    const actionItems =
        actionsFor?.id && selectedIds.includes(actionsFor.id!) && selectedGroups.length > 1
            ? selectedGroups
            : actionsFor
              ? [actionsFor]
              : [];

    return (
        <AppTemplate
            showBatchActions={selectedIds.length > 0}
            selectedCount={selectedIds.length}
            onClearSelection={() => select([])}
            batchActions={
                <GtkButton
                    accessibilityRole='button'
                    testID='Delete'
                    onPress={() => void handleDelete(selectedGroups)}
                    className='p-2'
                >
                    <GtkLabel className=''>Delete</GtkLabel>
                </GtkButton>
            }
            sideBar={
                sidebarOpen ? (
                    <AdminSideBar
                        header={
                            single ? (
                                <GtkBox className='flex-row items-center gap-2'>
                                    <AdwAvatar name={single.displayName ?? ''} size={24} />
                                    <GtkLabel numberOfLines={1} className='min-w-0 flex-1'>
                                        {single.displayName ?? ''}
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
            {loading ? (
                <GtkBox className='flex-1 items-center justify-center'>
                    <AdwSpinner />
                </GtkBox>
            ) : (
                <GroupsList
                    groups={groups}
                    selectedIds={selectedIds}
                    onToggleSelect={(group) => toggle(group.id)}
                    onToggleAll={() =>
                        select(
                            selectedIds.length === groups.length
                                ? []
                                : groups
                                      .map((g: {id?: string}) => g.id)
                                      .filter((id): id is string => typeof id === 'string'),
                        )
                    }
                    onShowDetails={(group) => {
                        if (group.id) select([group.id]);
                        setSidebarPanel('DetailsPanel');
                    }}
                    onShowEdit={(group) => showEdit(group)}
                    onOpenActions={(group) => setActionsFor(group)}
                />
            )}

            <ContextMenuOverlay visible={!!actionsFor} onClose={() => setActionsFor(null)}>
                <ContextActions
                    groups={actionItems}
                    onShowDetails={() => {
                        if (actionsFor?.id) select([actionsFor.id]);
                        setSidebarPanel('DetailsPanel');
                        setActionsFor(null);
                    }}
                    onEdit={() => {
                        if (!actionsFor) return;
                        setActionsFor(null);
                        showEdit(actionsFor);
                    }}
                    onDelete={() => {
                        const items = actionItems;
                        setActionsFor(null);
                        void handleDelete(items);
                    }}
                />
            </ContextMenuOverlay>
        </AppTemplate>
    );
}

const enhanced = withObservables([], ({database}: {database: Database}) => ({
    groupModels: observeGroups(database),
}));

const ConnectedAdminGroups = withDatabase(enhanced(AdminGroups));

export default function Guarded() {
    return (
        <RequireAbility action='read-all' subject='Group'>
            <ConnectedAdminGroups />
        </RequireAbility>
    );
}
