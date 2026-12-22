import {type MenuSelection} from '@plaatfm/extension-system/menuItem';
import {isEnabled, menuArgs} from '@/extensions/menuItem';
import ErrorScreen from '@/components/ErrorScreen';
import {
    APP_ADMIN_SETTINGS_SPACES_BATCH_ACTIONS,
    APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS,
    APP_ADMIN_SETTINGS_SPACES_SIDEBAR_ACTIONS,
} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useEffect, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import {confirm, prompt} from '@plaatfm/core/utils/dialogs_store';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import AppTemplate from '@/screens/logged_in/admin-settings/AppTemplate';
import RequireAbility from '@/screens/logged_in/admin-settings/RequireAbility';
import ContextMenuOverlay from '@/screens/logged_in/admin-settings/ContextMenuOverlay';
import ContextActions from '@/screens/logged_in/admin-settings/spaces/ContextActions';
import SpacesList from '@/screens/logged_in/admin-settings/spaces/SpacesList';
import ActionsPanel, {type SpaceAction} from '@/screens/logged_in/admin-settings/spaces/sidebar/ActionsPanel';
import MembersPanel, {type SpaceMemberWithRole} from '@/screens/logged_in/admin-settings/spaces/sidebar/MembersPanel';
import AdminSideBar, {type AdminSideBarPanel} from '@/screens/logged_in/admin-settings/SideBar';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {fetchAllDrives} from '@plaatfm/core/commands/remote/drive';
import {fetchPermissions} from '@plaatfm/core/commands/remote/share';
import {fetchRoleDefinitions} from '@plaatfm/core/commands/remote/role';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';
import {observeRoleDefinitions} from '@plaatfm/core/queries/servers/role';
import {observeSharesForDrive, shareToPermission} from '@plaatfm/core/queries/servers/share';
import {useServerUrl} from '@plaatfm/core/context/server';
import {navigateToPath, navigateToSpace} from '@plaatfm/core/utils/navigation';
import useDidMount from '@plaatfm/ui/useDidMount';
import type {Database} from '@nozbe/watermelondb';
import type ShareModel from '@plaatfm/core/database/models/server/share';
import {isProjectDrive} from '@plaatfm/core/client/rest/drives';
import type {Drive, UnifiedRoleDefinition} from '@plaatfm/core/client/rest/types';
import type {Space} from '@plaatfm/core/client/domain';

/**
 * Spaces.vue: the project-spaces table, its selection and the actions/members
 * sidebar. Row and sidebar actions both come from SPACE_ACTIONS
 * (src/actions/spaces.ts) — the same FileAction catalogue BatchActions.tsx
 * reads for files — filtered to the selected space via `availableActions`.
 */
function spaceToDrive(space: Space): Drive {
    // Keep the whole thing: graphPermissions (from root.permissions), special
    // folders and quota all live on it, and SPACE_ACTIONS gate on those. This
    // used to copy a handful of fields, which dropped `root` and made every
    // permission check fail even once ctx.drive was set.
    return space;
}

function SpaceMembersPanel({shareModels, roles}: {shareModels: ShareModel[]; roles: UnifiedRoleDefinition[]}) {
    const permissions = shareModels.filter((s) => !s.resourceId).map(shareToPermission);
    const members: SpaceMemberWithRole[] = permissions.flatMap((p) => {
        const role = roles.find((r) => r.id && p.roles?.includes(r.id))?.displayName ?? '';
        const entries: SpaceMemberWithRole[] = [];
        if (p.grantedToV2?.user) {
            const u = p.grantedToV2.user;
            entries.push({...u, id: u.id ?? '', displayName: u.displayName ?? '', role});
        }
        if (p.grantedToV2?.group) {
            const g = p.grantedToV2.group;
            entries.push({...g, id: g.id ?? '', displayName: g.displayName ?? '', isGroup: true, role});
        }
        return entries;
    });
    return <MembersPanel members={members} />;
}

const enhanceShares = withObservables(['driveId'], ({database, driveId}: {database: Database; driveId: string}) => ({
    shareModels: observeSharesForDrive(database, driveId),
}));

const ConnectedSpaceMembersPanel = withDatabase(enhanceShares(SpaceMembersPanel));

function AdminSpaces({drives, roleDefinitions: roles}: {drives: Space[]; roleDefinitions: UnifiedRoleDefinition[]}) {
    const serverUrl = useServerUrl();
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<Error | undefined>();
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarPanel, setSidebarPanel] = useState('SpaceActions');
    const [actionsFor, setActionsFor] = useState<Drive | null>(null);

    // Sync triggers only: both fetches write the database (all-drives sync
    // prunes revoked rows; role definitions land in the System table), and
    // the screen renders the observeSpaces/observeRoleDefinitions streams
    // injected below — never the fetch payloads.
    useDidMount(() => {
        void fetchAllDrives(serverUrl)
            .then((res) => {
                if ('error' in res && res.error) setError(res.error as Error);
            })
            .finally(() => setIsLoading(false));
        void fetchRoleDefinitions(serverUrl);
    });

    const spaces = drives.map(spaceToDrive).filter((d) => isProjectDrive(d as unknown as Drive));

    const single = selectedIds.length === 1 ? spaces.find((s) => s.id === selectedIds[0]) : undefined;

    // Selecting a space syncs its root shares into the Share table; the
    // connected members panel observes them from there.
    useEffect(() => {
        if (single?.id) void fetchPermissions(serverUrl, single.id, undefined);
    }, [serverUrl, single?.id]);

    function select(ids: string[]) {
        setSelectedIds(ids);
        setSidebarOpen(ids.length > 0);
    }

    const toggle = (id?: string) => {
        if (!id) return;
        select(selectedIds.includes(id) ? selectedIds.filter((i) => i !== id) : [...selectedIds, id]);
    };

    function ctxFor(space?: Drive): MenuSelection {
        return {
            serverUrl,
            driveId: space?.id ?? '',
            path: '/',
            resources: [],
            drive: space,
        };
    }

    // web's admin-settings Spaces screen reads its own two points rather than
    // the space catalogue: the row menu and the sidebar's Actions panel can
    // differ (useSpaceActions.ts registers `upload-space-image` at only one).
    const {menuItem: contextActions} = useExtensionPoint(APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS);
    const {menuItem: sidebarActions} = useExtensionPoint(APP_ADMIN_SETTINGS_SPACES_SIDEBAR_ACTIONS);
    const {menuItem: batchPointActions} = useExtensionPoint(APP_ADMIN_SETTINGS_SPACES_BATCH_ACTIONS);
    const {request} = useExtensionBus();

    function spaceActionsFor(space: Drive, actions = contextActions): SpaceAction[] {
        const ctx = ctxFor(space);
        return actions
            .filter((item) => isEnabled(item, ctx))
            .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))
            .map((a) => ({
                id: a.id,
                label: a.label,
                icon: a.icon,
                onPress: async () => {
                    // Close the row context menu first: left open, its popover covers
                    // the row's ⋮ button (and shows stale actions) after the run.
                    setActionsFor(null);
                    await request(a.action, menuArgs(a, ctx));
                },
            }));
    }

    if (error) {
        return <ErrorScreen error={error} />;
    }

    const selectedSpaces = spaces.filter((space) => !!space.id && selectedIds.includes(space.id));

    // A batch action shows only where it applies to every selected space, and runs over each.
    const batchBar: SpaceAction[] = batchPointActions
        .filter(
            (action) => selectedSpaces.length > 0 && selectedSpaces.every((space) => isEnabled(action, ctxFor(space))),
        )
        .map((action) => ({
            id: action.id,
            label: action.label,
            icon: action.icon,
            onPress: async () => {
                for (const space of selectedSpaces) await request(action.action, menuArgs(action, ctxFor(space)));
                select([]);
            },
        }));

    const panels: AdminSideBarPanel[] = single
        ? [
              {
                  id: 'SpaceActions',
                  label: 'Actions',
                  icon: 'circle-play',
                  render: () => <ActionsPanel actions={spaceActionsFor(single, sidebarActions)} />,
              },
              {
                  id: 'SpaceMembers',
                  label: 'Members',
                  icon: 'users',
                  render: () => <ConnectedSpaceMembersPanel driveId={single.id} roles={roles} />,
              },
          ]
        : [];

    return (
        <AppTemplate
            batchActions={<ActionBar actions={batchBar} />}
            showBatchActions={selectedIds.length > 0}
            selectedCount={selectedIds.length}
            onClearSelection={() => select([])}
            sideBar={
                sidebarOpen && single ? (
                    <AdminSideBar
                        header={
                            <GtkLabel numberOfLines={1} className='min-w-0 flex-1'>
                                {single.name}
                            </GtkLabel>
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
                <SpacesList
                    spaces={spaces}
                    selectedIds={selectedIds}
                    onOpen={(space) => navigateToSpace(space.driveAlias)}
                    onToggleSelect={(space) => toggle(space.id)}
                    onToggleAll={() =>
                        select(
                            selectedIds.length === spaces.length
                                ? []
                                : spaces
                                      .map((s: {id?: string}) => s.id)
                                      .filter((id): id is string => typeof id === 'string'),
                        )
                    }
                    onShowDetails={(space) => {
                        if (space.id) select([space.id]);
                        setSidebarPanel('SpaceActions');
                    }}
                    renderActions={(space) => (
                        <GtkButton
                            testID={`Show context menu for ${space.name}`}
                            accessibilityRole='button'
                            accessibilityLabel={`Show context menu for ${space.name}`}
                            onPress={() => setActionsFor(space)}
                            className='p-1'
                        >
                            <GtkLabel className=''>⋮</GtkLabel>
                        </GtkButton>
                    )}
                />
            )}

            <ContextMenuOverlay visible={!!actionsFor} onClose={() => setActionsFor(null)}>
                {actionsFor ? <ContextActions actions={spaceActionsFor(actionsFor)} /> : null}
            </ContextMenuOverlay>
        </AppTemplate>
    );
}

/** The action rows either side of the selection: "New Space", and the batch actions. */
function ActionBar({actions}: {actions: SpaceAction[]}) {
    if (actions.length === 0) return null;
    return (
        <GtkBox className='flex-row items-center gap-1'>
            {actions.map((action) => (
                <GtkButton
                    key={action.id}
                    accessibilityRole='button'
                    accessibilityLabel={action.label}
                    onPress={action.onPress}
                    className='flex-row items-center gap-1 p-2'
                >
                    <GtkImage name={action.icon ?? 'dot'} className='' />
                    <GtkLabel className=''>{action.label}</GtkLabel>
                </GtkButton>
            ))}
        </GtkBox>
    );
}

const enhanced = withObservables([], ({database}: {database: Database}) => ({
    drives: observeSpaces(database),
    roleDefinitions: observeRoleDefinitions(database),
}));

const ConnectedAdminSpaces = withDatabase(enhanced(AdminSpaces));

export default function Guarded() {
    return (
        <RequireAbility action='read-all' subject='Drive'>
            <ConnectedAdminSpaces />
        </RequireAbility>
    );
}
