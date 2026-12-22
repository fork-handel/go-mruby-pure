import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import ErrorScreen from '@/components/ErrorScreen';
import {
    APP_FILES_FOLDER_VIEWS_SHARED_WITH_ME,
    APP_FILES_SHARED_WITH_ME_BATCH_ACTIONS,
} from '@plaatfm/extension-system/extension-points';
import {useCallback, useEffect, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AppBar from '@/screens/logged_in/files/AppBar';
import SharesNavigation, {SharesVisibilityFilter} from '@/screens/logged_in/files/SharesNavigation';
import SharedWithMeSection from '@/screens/logged_in/files/SharedWithMeSection';
import SideBar from '@/components/shell/SideBar';
import DetailsPane from '@/components/shell/DetailsPane';
import {useSideBarPanels} from '@/screens/logged_in/files/sidebar/panels';
import {usePrefs} from '@/hooks/prefs';
import {clearSelection, replaceSelection} from '@plaatfm/core/store/selection_store';
import {useSelection} from '@/hooks/selection';
import {openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import GtkBox from '@plaatfm/ui/GtkBox';
import {useServerUrl} from '@plaatfm/core/context/server';
import {fetchSharedWithMe} from '@plaatfm/core/commands/remote/resource';
import {observeSharedWithMeResources} from '@plaatfm/core/queries/servers/resource';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';
import {shareItemToResource} from '@plaatfm/core/utils/resources';
import BatchActions from '@/screens/logged_in/files/BatchActions';
import {prompt, confirm} from '@plaatfm/core/utils/dialogs_store';
import {navigateToPath} from '@plaatfm/core/utils/navigation';

import type {Database} from '@nozbe/watermelondb';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

// The with-me list observes the database rows fetchSharedWithMe writes
// (mattermost-mobile's connector pattern, as in the trash/favorites lists):
// a share arriving or being revoked over SSE refetches into the DB and the
// open view updates without a reload (spec 22.4). Rows are mapped through
// shareItemToResource on the raw payload because the sharer info lives in
// remoteItem.permissions, which resourceModelToResource does not surface.
function SharesWithMeInner({resourceModels}: {resourceModels: ResourceModel[]}) {
    const serverUrl = useServerUrl();
    const [isLoading, setIsLoading] = useState(!resourceModels.length);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState<unknown>();
    const load = useCallback(async () => {
        setIsFetching(true);
        const result = await fetchSharedWithMe(serverUrl);
        if ('error' in result) {
            setError(result.error);
        } else {
            setError(undefined);
        }
        setIsFetching(false);
    }, [serverUrl]);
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
    const {activePanel} = useSideBar();
    const owner = 'shares:with-me';
    const {resources: selectionResources} = useSelection(owner);
    const {sharesVisibility} = usePrefs();

    const resources = resourceModels
        .map((model) => shareItemToResource(safeParseJSON<Record<string, any>>(model.rawJson)))
        .filter((r) => r.hidden === (sharesVisibility === 'hidden'));
    const panels = useSideBarPanels({resources: selectionResources});

    // The sync trio is the action surface this view offers (specs 14.2/14.3):
    // BatchActions with an explicit set, the trash view's pattern, because the
    // registered batch catalogue assumes DAV-addressable resources in
    // ctx.driveId -- jail rows are Graph items addressed per-resource instead.
    // The sidebar panels stay ctx-less until the share-permissions mapping
    // (spec 14.4) makes their DAV-gated actions safe to offer here.
    const ctx: MenuSelection = {
        serverUrl,
        driveId: selectionResources[0]?.driveId ?? '',
        path: '/',
        resources: [...selectionResources],
    };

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
                    viewPoint={APP_FILES_FOLDER_VIEWS_SHARED_WITH_ME}
                    root='Shared with me'
                    path='/'
                    onNavigate={() => {}}
                    navigation={SharesNavigation}
                    filter={SharesVisibilityFilter}
                    actions={
                        selectionResources.length > 0 ? (
                            <BatchActions
                                context={ctx}
                                point={APP_FILES_SHARED_WITH_ME_BATCH_ACTIONS}
                                onActionRun={() => clearSelection(owner)}
                            />
                        ) : undefined
                    }
                />
                {isLoading ? (
                    <GtkBox className='flex-1 items-center justify-center'>
                        <AdwSpinner />
                    </GtkBox>
                ) : (
                    <SharedWithMeSection
                        viewPoint={APP_FILES_FOLDER_VIEWS_SHARED_WITH_ME}
                        title='Shared with me'
                        items={resources}
                        loading={false}
                        refreshing={isFetching && !isLoading}
                        onRefresh={load}
                        owner={owner}
                        onOpen={(resource) => replaceSelection(owner, [resource])}
                        onAct={(resources) => replaceSelection(owner, resources)}
                    />
                )}
            </GtkBox>
        </DetailsPane>
    );
}

const enhanceResources = withObservables([], ({database}: {database: Database}) => ({
    resourceModels: observeSharedWithMeResources(database),
}));

export default withDatabase(enhanceResources(SharesWithMeInner));
