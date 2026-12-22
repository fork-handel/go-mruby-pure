import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import {type MenuSelection} from '@plaatfm/extension-system/menuItem';
import {menuArgs} from '@/extensions/menuItem';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import ErrorScreen from '@/components/ErrorScreen';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import {
    APP_FILES_FOLDER_VIEWS_TRASH,
    APP_FILES_TRASH_TOOLBAR_ACTIONS,
} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {useLocalSearchParams} from 'expo-router';
import {useCallback, useEffect, useState} from 'react';
import AppBar from '@/screens/logged_in/files/AppBar';
import ResourceList from '@/screens/logged_in/files/ResourceList';
import SideBar from '@/components/shell/SideBar';
import DetailsPane from '@/components/shell/DetailsPane';
import {useSideBarPanels} from '@/screens/logged_in/files/sidebar/panels';
import {clearSelection, getOwnerSelection, replaceSelection} from '@plaatfm/core/store/selection_store';
import {useSelection} from '@/hooks/selection';
import {openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {confirm} from '@plaatfm/core/utils/dialogs_store';
import TrashContextActions from '@/screens/logged_in/files/TrashContextActions';
import TrashQuickActions from '@/screens/logged_in/files/TrashQuickActions';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import {fetchTrash} from '@plaatfm/core/commands/remote/resource';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';
import {observeTrashResources} from '@plaatfm/core/queries/servers/resource';
import {resolveDriveAlias} from '@plaatfm/core/utils/drive_alias';
import {navigateToPath} from '@plaatfm/core/utils/navigation';
import {resourceModelToResource} from '@plaatfm/core/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@plaatfm/core/client/domain';

type WithDatabaseArgs = {database: Database};
type RouteProps = {drives: Space[]};

const enhance = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
}));

const enhanceResources = withObservables(['driveId'], ({database, driveId}: {database: Database; driveId: string}) => ({
    resourceModels: observeTrashResources(database, driveId),
}));

const TrashForDrive = withDatabase(enhanceResources(TrashForDriveInner));

function TrashRoute({drives}: RouteProps) {
    const params = useLocalSearchParams<{driveAliasAndItem?: string | string[]}>();
    const segments = ([] as string[]).concat(params.driveAliasAndItem ?? []);
    const serverUrl = useServerUrl();
    const [drivesLoading, setDrivesLoading] = useState(!drives.length);
    const [drivesError, setDrivesError] = useState<unknown>();

    useDidMount(() => {
        fetchDrives(serverUrl)
            .then((result) => {
                if ('error' in result) {
                    setDrivesError(result.error);
                }
            })
            .finally(() => setDrivesLoading(false));
    });

    const {drive} = resolveDriveAlias(drives, segments);

    const failure = drivesError;
    if (failure) {
        return <ErrorScreen error={failure} />;
    }

    if (!drivesLoading && !drive) {
        return (
            <AdwStatusPage
                icon='cloud-off'
                title='Space not found'
                description={`No space matches “${segments.join('/')}”.`}
            />
        );
    }

    if (!drive) {
        return <GtkBox className='flex-1' />;
    }

    return <TrashForDrive drive={drive as Space & {driveAlias?: string; id: string}} driveId={drive.id} />;
}

function TrashForDriveInner({
    drive,
    resourceModels,
}: {
    drive: Space & {driveAlias?: string; id: string};
    driveId: string;
    resourceModels: ResourceModel[];
}) {
    const serverUrl = useServerUrl();
    const {activePanel} = useSideBar();
    const owner = `trash:${drive.id}`;
    const {resources: selectionResources} = useSelection(owner);
    const [isLoading, setIsLoading] = useState(!resourceModels.length);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState<unknown>();
    const {request} = useExtensionBus();
    const {menuItem: toolbarActions} = useExtensionPoint(APP_FILES_TRASH_TOOLBAR_ACTIONS);

    const load = useCallback(async () => {
        setIsFetching(true);
        const result = await fetchTrash(serverUrl, drive.id);
        if ('error' in result) {
            setError(result.error);
        } else {
            setError(undefined);
        }
        setIsFetching(false);
    }, [drive.id, serverUrl]);

    useEffect(() => {
        let cancelled = false;
        if (!resourceModels.length) setIsLoading(true);
        load().finally(() => {
            if (!cancelled) setIsLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [load]);

    const resources = resourceModels.map(resourceModelToResource);
    const panels = useSideBarPanels({resources: selectionResources, isTrash: true});

    if (error) {
        return <ErrorScreen error={error} />;
    }

    const quickActionsContext: Omit<MenuSelection, 'resources'> = {
        serverUrl,
        driveId: drive.id,
        path: '/',
        drive,
    };

    const selectionContext: MenuSelection = {...quickActionsContext, resources: [...selectionResources]};

    async function runTrashAction(item: MenuItemExtension, actionResources = getOwnerSelection(owner).resources) {
        const context: MenuSelection = {
            serverUrl,
            driveId: drive.id,
            path: '/',
            resources: [...actionResources],
            drive,
        };
        await request(item.action, menuArgs(item, context));
        clearSelection(owner);
    }

    return (
        <DetailsPane
            sidebar={
                <SideBar
                    resources={selectionResources}
                    panels={panels}
                    activePanelId={activePanel}
                    onSelectPanel={openSideBarPanel}
                />
            }
        >
            <GtkBox className='min-w-0 flex-1'>
                <AppBar
                    root={drive.name ?? 'Trash'}
                    path='/'
                    onNavigate={() => {}}
                    viewPoint={APP_FILES_FOLDER_VIEWS_TRASH}
                />
                <GtkBox className='flex-row items-center justify-between gap-4 border-b px-4 py-2'>
                    {selectionResources.length > 0 ? (
                        <GtkBox className='flex-row gap-4'>
                            <TrashContextActions context={selectionContext} onActionRun={() => clearSelection(owner)} />
                        </GtkBox>
                    ) : (
                        <GtkBox />
                    )}
                    {toolbarActions.map((item) => (
                        <GtkButton
                            key={item.id}
                            testID={item.label}
                            disabled={resources.length === 0}
                            onPress={() => {
                                void runTrashAction(item);
                            }}
                        >
                            <GtkLabel className=''>{item.label}</GtkLabel>
                        </GtkButton>
                    ))}
                </GtkBox>
                <ResourceList
                    owner={owner}
                    viewPoint={APP_FILES_FOLDER_VIEWS_TRASH}
                    resources={resources}
                    loading={isLoading}
                    refreshing={isFetching && !isLoading}
                    onRefresh={() => {
                        void load();
                    }}
                    onOpen={(resource) => replaceSelection(owner, [resource])}
                    onAct={(resources) => replaceSelection(owner, resources)}
                    quickActionsContext={quickActionsContext}
                    QuickActionsComponent={TrashQuickActions}
                />
            </GtkBox>
        </DetailsPane>
    );
}

export default withDatabase(enhance(TrashRoute));
