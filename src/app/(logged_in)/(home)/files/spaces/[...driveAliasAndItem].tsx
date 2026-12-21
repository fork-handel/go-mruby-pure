import {isEnabled, menuArgs} from '@plaatfm/extension-system/menuItem';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import ErrorScreen from '@/components/ErrorScreen';
import {useExtensionPoint, GLOBAL_FILES_DEFAULT_ACTION_FALLBACK} from '@plaatfm/extension-system/extension-points';
import {useLocalSearchParams} from 'expo-router';
import {useCallback, useEffect, useState} from 'react';
import AppBar from '@/components/logged_in/files/AppBar';
import BatchActions from '@/components/logged_in/files/BatchActions';
import DropZone from '@/components/logged_in/files/DropZone';
import NotFoundMessage from '@/components/logged_in/files/NotFoundMessage';
import ResourceList from '@/components/logged_in/files/ResourceList';
import SideBar from '@/components/logged_in/shell/SideBar';
import DetailsPane from '@/components/logged_in/shell/DetailsPane';
import SpaceHeader from '@/components/logged_in/files/SpaceHeader';
import {useSideBarPanels} from '@/components/logged_in/files/sidebar/panels';
import {isPersonalDrive, isProjectDrive} from '@/api/rest/drives';
import {clearSelection} from '@/store/selection_store';
import {useSelection} from '@/hooks/selection';
import {openSideBarPanel} from '@/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {prompt, confirm} from '@/store/dialogs_store';
import {openActions, openDefaultApp} from '@/components/logged_in/files/sheets';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {ActionContext} from '@/actions';
import {useKeyboardActions} from '@/actions/keyboard';
import GtkBox from '@plaatfm/ui/GtkBox';
import {debug} from '@plaatfm/ui/debug';
import {fetchDrives} from '@/commands/remote/drive';
import {fetchResourcesByPath} from '@/commands/remote/resource';
import type {Space} from '@/api/domain';
import type ResourceModel from '@/database/models/server/resource';
import {useServerUrl} from '@/context/server';
import useDidMount from '@/hooks/useDidMount';
import {usePrefs} from '@/hooks/prefs';
import {observeSpaces} from '@/queries/servers/drive';
import {observeResourceByPath, observeResourcesByParentPath} from '@/queries/servers/resource';
import {resolveDriveAlias} from '@/utils/drive_alias';
import {navigateToSpace, navigateToSpacesOverview} from '@/utils/navigation';
import {resourceModelToResource, sortResources} from '@/utils/resources';

import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};
type RouteProps = {drives: Space[]};
type SpaceDrive = Space & {driveAlias?: string; id: string};

const log = debug('plaat:render');

const enhance = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
}));

const enhanceResources = withObservables(
    ['driveId', 'path'],
    ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
        resourceModels: observeResourcesByParentPath(database, driveId, path),
        // The open folder itself (its listing fetch writes the self row too): its
        // DAV permissions gate the create/upload menu, upstream's
        // `currentFolder.canCreate()`.
        folderModel: observeResourceByPath(database, driveId, path),
    }),
);

const SpaceForDrive = withDatabase(enhanceResources(SpaceForDriveInner));

function SpaceRoute({drives}: RouteProps) {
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

    const {drive, path} = resolveDriveAlias(drives, segments);

    const failure = drivesError;
    if (failure) {
        return <ErrorScreen error={failure} />;
    }

    if (!drivesLoading && !drive) {
        return (
            <NotFoundMessage
                onGoToSpaces={() => navigateToSpacesOverview()}
                onGoHome={() => navigateToSpace('personal')}
            />
        );
    }

    if (!drive) {
        // still loading
        return <GtkBox className='flex-1' />;
    }

    return <SpaceForDrive drive={drive as SpaceDrive} path={path} driveId={drive.id!} />;
}

function SpaceForDriveInner({
    drive,
    path,
    resourceModels,
    folderModel,
}: {
    drive: SpaceDrive;
    driveId: string;
    path: string;
    resourceModels: ResourceModel[];
    folderModel?: ResourceModel;
}) {
    const serverUrl = useServerUrl();
    const {activePanel} = useSideBar();
    const owner = `folder:${drive.id}:${path}`;
    const {resources: selectionResources} = useSelection(owner);
    const prefs = usePrefs();
    const [isLoading, setIsLoading] = useState(!resourceModels.length);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState<unknown>();

    const load = useCallback(async () => {
        setIsFetching(true);
        const result = await fetchResourcesByPath(serverUrl, drive.id, path);
        if ('error' in result) {
            setError(result.error);
        } else {
            // A file deep link (spec 11.2): open the app that handles the file; if
            // none does, show its containing folder instead of an empty non-folder
            // listing. The file itself was upserted by fetchResourcesByPath.
            if (result.self?.type === 'file') {
                if (!openDefaultApp(result.self, drive.driveAlias, drive.id)) {
                    const segments = path.split('/').filter(Boolean);
                    segments.pop();
                    navigateToSpace(drive.driveAlias, segments.length ? `/${segments.join('/')}` : '/', true);
                }
                setIsFetching(false);
                return;
            }
            setError(undefined);
        }
        setIsFetching(false);
    }, [drive.id, path, serverUrl]);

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

    const resources = sortResources(
        resourceModels.map(resourceModelToResource).filter((r) => prefs.showHiddenFiles || !r.hidden),
        prefs.sortBy,
        prefs.sortDir,
    );
    const personal = isPersonalDrive(drive);
    const {menuItem: fallbackActions} = useExtensionPoint(GLOBAL_FILES_DEFAULT_ACTION_FALLBACK);
    const {request} = useExtensionBus();

    const navigate = (target: string) => navigateToSpace(drive.driveAlias, target);

    const ctx: ActionContext = {
        serverUrl,
        driveId: drive.id,
        path,
        resources: [...selectionResources],
        // The open space, for the space actions registered at the global points
        // (rename, readme/image, duplicate, ...).
        drive,
        navigate,
        prompt,
        confirm,
    };
    const panels = useSideBarPanels({resources: selectionResources, ctx});
    log('Space render', {path, rows: resources.length, drive: drive.driveAlias});
    useKeyboardActions({...ctx, resources});

    if (error) {
        return <ErrorScreen error={error} />;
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
            <GtkBox className='relative min-w-0 flex-1'>
                <DropZone />
                <AppBar
                    root={personal ? 'Home' : (drive.name ?? 'Files')}
                    rootType={personal ? 'home' : 'mount'}
                    path={path}
                    driveId={drive.id}
                    folderPermissions={folderModel ? resourceModelToResource(folderModel).permissions : undefined}
                    completions={resources.filter((r) => r.type === 'folder').map((r) => r.path)}
                    onNavigate={navigate}
                    actions={
                        selectionResources.length > 0 ? (
                            <BatchActions context={ctx} onActionRun={() => clearSelection(owner)} />
                        ) : undefined
                    }
                />
                {isProjectDrive(drive) && path === '/' ? <SpaceHeader space={drive} /> : null}
                <GtkBox className='flex-1'>
                    <ResourceList
                        owner={owner}
                        resources={resources}
                        loading={isLoading}
                        refreshing={isFetching && !isLoading}
                        onRefresh={() => {
                            void load();
                        }}
                        onOpen={(resource) => {
                            if (resource.type === 'folder') return navigate(resource.path);
                            if (openDefaultApp(resource, drive.driveAlias ?? '', drive.id)) return;
                            const forResource = {...ctx, resources: [resource]};
                            const fallback = fallbackActions
                                .filter((item) => isEnabled(item, forResource))
                                .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))[0];
                            if (fallback) return void request(fallback.action, menuArgs(fallback, forResource));
                            openActions(drive.id, path, [resource.id]);
                        }}
                        onAct={(resources) =>
                            openActions(
                                drive.id,
                                path,
                                resources.map((r) => r.id),
                            )
                        }
                        quickActionsContext={ctx}
                    />
                </GtkBox>
            </GtkBox>
        </DetailsPane>
    );
}

export default withDatabase(enhance(SpaceRoute));
