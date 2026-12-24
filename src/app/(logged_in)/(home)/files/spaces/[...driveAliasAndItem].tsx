import {type MenuSelection} from '@plaatfm/extension-system/menuItem';
import {isEnabled, menuArgs} from '@/extensions/menuItem';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import ErrorScreen from '@/components/ErrorScreen';
import {GLOBAL_FILES_DEFAULT_ACTION_FALLBACK} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useLocalSearchParams} from 'expo-router';
import {useCallback, useEffect, useState} from 'react';
import AppBar from '@/screens/logged_in/files/AppBar';
import BatchActions from '@/screens/logged_in/files/BatchActions';
import DropZone from '@/screens/logged_in/files/DropZone';
import NotFoundMessage from '@/screens/logged_in/files/NotFoundMessage';
import ResourceList from '@/screens/logged_in/files/ResourceList';
import SideBar from '@/components/shell/SideBar';
import DetailsPane from '@/components/shell/DetailsPane';
import SpaceHeader from '@/screens/logged_in/files/SpaceHeader';
import WhitespaceContextMenu from '@/screens/logged_in/files/WhitespaceContextMenu';
import {useSideBarPanels} from '@/screens/logged_in/files/sidebar/panels';
import {isPersonalDrive, isProjectDrive} from '@plaatfm/core/client/rest/drives';
import {clearSelection} from '@plaatfm/core/store/selection_store';
import {useSelection} from '@/hooks/selection';
import {useFileClaims} from '@/hooks/apps';
import {openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {prompt, confirm} from '@plaatfm/core/utils/dialogs_store';
import {openActions, openDefaultApp} from '@/screens/logged_in/files/sheets';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {useKeyboardActions} from '@/hooks/keyboard_actions';
import GtkBox from '@plaatfm/ui/GtkBox';
import {debug} from '@plaatfm/ui/debug';
import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';
import {useServerUrl} from '@plaatfm/core/context/server';
import {logDebug} from '@plaatfm/core/utils/log';
import useDidMount from '@plaatfm/ui/useDidMount';
import {usePrefs} from '@/hooks/prefs';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';
import {observeResourceByPath, observeResourcesByParentPath} from '@plaatfm/core/queries/servers/resource';
import {resolveDriveAlias} from '@plaatfm/core/utils/drive_alias';
import {navigateToSpace, navigateToSpacesOverview} from '@plaatfm/core/utils/navigation';
import {resourceModelToResource, sortResources} from '@plaatfm/core/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@plaatfm/core/client/domain';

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
    logDebug('SpaceRoute: rendering', drives.length);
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
    logDebug('SpaceRoute: resolved drive', drive?.id, path);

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
    logDebug('SpaceForDriveInner: rendering', drive.id, path, resourceModels.length);
    const serverUrl = useServerUrl();
    const claims = useFileClaims();
    const {activePanel} = useSideBar();
    const owner = `folder:${drive.id}:${path}`;
    const {resources: selectionResources} = useSelection(owner);
    const prefs = usePrefs();
    const [isLoading, setIsLoading] = useState(!resourceModels.length);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState<unknown>();
    logDebug('SpaceForDriveInner: hooks ready', drive.id, path);

    const load = useCallback(async () => {
        logDebug('SpaceForDriveInner: loading resources', drive.id, path);
        setIsFetching(true);
        const result = await fetchResourcesByPath(serverUrl, drive.id, path);
        logDebug('SpaceForDriveInner: resource load finished', 'error' in result);
        if ('error' in result) {
            setError(result.error);
        } else {
            // A file deep link (spec 11.2): open the app that handles the file; if
            // none does, show its containing folder instead of an empty non-folder
            // listing. The file itself was upserted by fetchResourcesByPath.
            if (result.self?.type === 'file') {
                if (!openDefaultApp(serverUrl, claims, result.self, drive.driveAlias, drive.id)) {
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
    logDebug('SpaceForDriveInner: resources derived', resources.length);
    const personal = isPersonalDrive(drive);
    const {menuItem: fallbackActions} = useExtensionPoint(GLOBAL_FILES_DEFAULT_ACTION_FALLBACK);
    const {request} = useExtensionBus();

    const navigate = (target: string) => navigateToSpace(drive.driveAlias, target);

    const ctx: MenuSelection = {
        serverUrl,
        driveId: drive.id,
        path,
        resources: [...selectionResources],
        // The open space, for the space actions registered at the global points
        // (rename, readme/image, duplicate, ...).
        drive,
    };
    const panels = useSideBarPanels({resources: selectionResources, ctx});
    logDebug('SpaceForDriveInner: sidebar panels ready', panels.length);
    log('Space render', {path, rows: resources.length, drive: drive.driveAlias});
    useKeyboardActions({...ctx, resources});
    logDebug('SpaceForDriveInner: keyboard actions ready');

    if (error) {
        logDebug('SpaceForDriveInner: rendering error');
        return <ErrorScreen error={error} />;
    }

    logDebug('SpaceForDriveInner: returning view', isLoading, isFetching);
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
                <WhitespaceContextMenu driveId={drive.id ?? ''} path={path}>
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
                                if (openDefaultApp(serverUrl, claims, resource, drive.driveAlias ?? '', drive.id))
                                    return;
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
                </WhitespaceContextMenu>
            </GtkBox>
        </DetailsPane>
    );
}

export default withDatabase(enhance(SpaceRoute));
