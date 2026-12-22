import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import ErrorScreen from '@/components/ErrorScreen';
import {
    APP_FILES_FOLDER_VIEWS_PROJECT_SPACES,
    GLOBAL_SPACES_BATCH_ACTIONS,
    GLOBAL_SPACES_CREATE_ACTIONS,
    GLOBAL_SPACES_SIDEBAR_ACTIONS,
} from '@plaatfm/extension-system/extension-points';
import {useCallback, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AppBar from '@/screens/logged_in/files/AppBar';
import BatchActions from '@/screens/logged_in/files/BatchActions';
import FileActions from '@/screens/logged_in/files/sidebar/FileActions';
import SharesPanel from '@/screens/logged_in/files/sidebar/SharesPanel';
import ProjectsList from '@/screens/logged_in/spaces/ProjectsList';
import SideBar, {type SideBarPanel} from '@/components/shell/SideBar';
import DetailsPane from '@/components/shell/DetailsPane';
import SpaceDetails from '@/screens/logged_in/spaces/sidebar/SpaceDetails';
import SpaceDetailsMultiple from '@/screens/logged_in/spaces/sidebar/SpaceDetailsMultiple';
import SpaceInfo from '@/screens/logged_in/spaces/sidebar/SpaceInfo';
import SpaceNoSelection from '@/screens/logged_in/spaces/sidebar/SpaceNoSelection';
import {openSideBar, openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {prompt, confirm} from '@plaatfm/core/utils/dialogs_store';
import {canShare} from '@plaatfm/core/store/capabilities_store';
import {isDriveDisabled, isProjectDrive} from '@plaatfm/core/client/rest/drives';
import GtkBox from '@plaatfm/ui/GtkBox';
import {useSideBar} from '@/hooks/side_bar';
import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import {navigateToPath, navigateToSpace} from '@plaatfm/core/utils/navigation';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';

import type {Database} from '@nozbe/watermelondb';
import type {Drive} from '@plaatfm/core/client/rest/types';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {Space} from '@plaatfm/core/client/domain';

type Props = {
    drives: Space[];
};
type WithDatabaseArgs = {database: Database};

function spaceAsResource(space: Drive): Resource {
    return {
        id: space.id ?? '',
        name: space.name ?? '',
        path: '/',
        type: 'folder',
        size: 0,
        mtime: '',
        permissions: '',
        favorite: false,
    };
}

function FilesProjects({drives}: Props) {
    const serverUrl = useServerUrl();
    const spaces = (drives as unknown as Drive[]).filter((d) => isProjectDrive(d));
    const enabled = spaces.filter((s) => !isDriveDisabled(s));
    const [loading, setLoading] = useState(!drives.length);
    const [refreshing, setRefreshing] = useState(false);
    const [fetchError, setFetchError] = useState<unknown>();
    const [selected, setSelected] = useState<Drive[]>([]);
    const {activePanel} = useSideBar();

    useDidMount(() => {
        fetchDrives(serverUrl)
            .then((result) => {
                if ('error' in result) {
                    setFetchError(result.error);
                }
            })
            .finally(() => setLoading(false));
    });

    const refetch = useCallback(async () => {
        setRefreshing(true);
        const result = await fetchDrives(serverUrl);
        setFetchError('error' in result ? result.error : undefined);
        setRefreshing(false);
    }, [serverUrl]);

    function open(space: Drive) {
        navigateToSpace(space.driveAlias);
    }

    function toggle(space: Drive) {
        setSelected((prev) =>
            prev.some((s) => s.id === space.id) ? prev.filter((s) => s.id !== space.id) : [...prev, space],
        );
        openSideBar();
    }

    const navigate = (href: string) => navigateToPath(href);

    const spaceCtx: MenuSelection | undefined =
        selected.length === 1 && selected[0].id
            ? {
                  serverUrl,
                  driveId: selected[0].id,
                  path: '/',
                  resources: [spaceAsResource(selected[0])],
                  // The selected space itself, which is what the space actions gate on
                  // (`spaceOf` reads ctx.drive; without it every action was disabled).
                  drive: selected[0],
              }
            : undefined;

    const createCtx: MenuSelection = {
        serverUrl,
        driveId: '',
        path: '/',
        resources: [],
    };

    const panels: SideBarPanel[] =
        selected.length === 0
            ? [{id: 'details', label: 'Details', isRoot: true, render: () => <SpaceNoSelection />}]
            : selected.length > 1
              ? [
                    {
                        id: 'details',
                        label: 'Details',
                        isRoot: true,
                        render: () => <SpaceDetailsMultiple spaces={selected} />,
                    },
                ]
              : [
                    {id: 'details', label: 'Details', isRoot: true, render: () => <SpaceDetails space={selected[0]} />},
                    {
                        id: 'actions',
                        label: 'Actions',
                        icon: 'circle-play' as const,
                        render: () => <FileActions ctx={spaceCtx!} point={GLOBAL_SPACES_SIDEBAR_ACTIONS} />,
                    },
                    ...(canShare(serverUrl)
                        ? [
                              {
                                  id: 'sharing',
                                  icon: 'user-plus' as const,
                                  label: 'Members',
                                  render: () => (
                                      <SharesPanel
                                          driveId={selected[0].id ?? ''}
                                          showSpaceMembers
                                          canShare={canShare(serverUrl)}
                                          candidates={[]}
                                      />
                                  ),
                              },
                          ]
                        : []),
                ];

    if (fetchError && !drives.length) {
        return <ErrorScreen error={fetchError} />;
    }

    return (
        <DetailsPane
            sidebar={
                <SideBar
                    resources={selected.map(spaceAsResource)}
                    panels={panels}
                    activePanelId={activePanel}
                    onSelectPanel={openSideBarPanel}
                    renderInfo={() => <SpaceInfo space={selected.length === 1 ? selected[0] : null} />}
                />
            }
        >
            <GtkBox className='min-w-0 flex-1'>
                <AppBar
                    viewPoint={APP_FILES_FOLDER_VIEWS_PROJECT_SPACES}
                    root='Spaces'
                    path='/'
                    onNavigate={() => {}}
                    actions={
                        spaceCtx ? (
                            <BatchActions
                                context={spaceCtx}
                                point={GLOBAL_SPACES_BATCH_ACTIONS}
                                onActionRun={() => setSelected([])}
                            />
                        ) : selected.length === 0 ? (
                            <BatchActions context={createCtx} point={GLOBAL_SPACES_CREATE_ACTIONS} />
                        ) : undefined
                    }
                />
                {loading ? (
                    <GtkBox className='flex-1 items-center justify-center'>
                        <AdwSpinner />
                    </GtkBox>
                ) : (
                    <ProjectsList
                        spaces={enabled}
                        selectedIds={selected.map((s) => s.id).filter((id): id is string => !!id)}
                        refreshing={refreshing && !loading}
                        onRefresh={refetch}
                        onOpen={open}
                        onToggleSelect={toggle}
                    />
                )}
            </GtkBox>
        </DetailsPane>
    );
}

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
}));

export default withDatabase(enhanced(FilesProjects));
