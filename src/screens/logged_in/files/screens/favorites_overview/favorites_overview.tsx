import {APP_FILES_FOLDER_VIEWS_FAVORITES} from '@plaatfm/extension-system/extension-points';
import {useCallback, useState} from 'react';

import {fetchFavorites} from '@plaatfm/core/commands/remote/resource';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import ErrorScreen from '@/components/ErrorScreen';
import AppBar from '@/screens/logged_in/files/AppBar';
import BatchActions from '@/screens/logged_in/files/BatchActions';
import ResourceList from '@/screens/logged_in/files/ResourceList';
import SideBar from '@/components/shell/SideBar';
import DetailsPane from '@/components/shell/DetailsPane';
import GtkBox from '@plaatfm/ui/GtkBox';
import {useSideBarPanels} from '@/screens/logged_in/files/sidebar/panels';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {clearSelection} from '@plaatfm/core/store/selection_store';
import {useSelection} from '@/hooks/selection';
import {openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {prompt, confirm} from '@plaatfm/core/utils/dialogs_store';
import {useKeyboardActions} from '@/hooks/keyboard_actions';
import {navigateToPath, navigateToSpace} from '@plaatfm/core/utils/navigation';

type Props = {
    resources: Resource[];
};

function splitDriveId(resource: Resource) {
    const match = resource.path.match(/^\/spaces\/([^/]+)(\/.*)?$/);
    return {driveId: match?.[1] ?? '', path: match?.[2] || '/'};
}

export default function FavoritesOverview({resources}: Props) {
    const serverUrl = useServerUrl();
    const {activePanel} = useSideBar();
    const {resources: selectionResources} = useSelection('favorites');
    const [loading, setLoading] = useState(!resources.length);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<unknown>();

    useDidMount(() => {
        fetchFavorites(serverUrl)
            .then((result) => {
                if ('error' in result) {
                    setError(result.error);
                }
            })
            .finally(() => setLoading(false));
    });

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        const result = await fetchFavorites(serverUrl);
        setError('error' in result ? result.error : undefined);
        setRefreshing(false);
    }, [serverUrl]);

    const selected = selectionResources[0];
    const ctx: MenuSelection | undefined = selected
        ? {
              ...splitDriveId(selected),
              serverUrl,
              resources: [...selectionResources],
          }
        : undefined;
    const panels = useSideBarPanels({resources: selectionResources, ctx});
    useKeyboardActions(ctx ? {...ctx, resources} : undefined);

    // Stale data beats an error page: only fail when there is nothing to show.
    if (error && !resources.length) {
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
            <GtkBox className='min-w-0 flex-1'>
                <AppBar
                    viewPoint={APP_FILES_FOLDER_VIEWS_FAVORITES}
                    root='Favorites'
                    path='/'
                    onNavigate={() => {}}
                    actions={
                        ctx ? <BatchActions context={ctx} onActionRun={() => clearSelection('favorites')} /> : undefined
                    }
                />
                <ResourceList
                    owner='favorites'
                    viewPoint={APP_FILES_FOLDER_VIEWS_FAVORITES}
                    resources={resources}
                    loading={loading}
                    refreshing={refreshing && !loading}
                    onRefresh={onRefresh}
                    onOpen={(resource) => {
                        if (resource.type === 'folder') {
                            navigateToSpace('personal', resource.path);
                        }
                    }}
                    onAct={() => {}}
                />
            </GtkBox>
        </DetailsPane>
    );
}
