import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import ErrorScreen from '@/components/ErrorScreen';
import {APP_FILES_FOLDER_VIEWS_SHARED_VIA_LINK} from '@plaatfm/extension-system/extension-points';
import {useCallback, useEffect, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AppBar from '@/screens/logged_in/files/AppBar';
import SharesNavigation from '@/screens/logged_in/files/SharesNavigation';
import ResourceList from '@/screens/logged_in/files/ResourceList';
import SideBar from '@/components/shell/SideBar';
import DetailsPane from '@/components/shell/DetailsPane';
import DateFilter from '@/components/DateFilter';
import {useSideBarPanels} from '@/screens/logged_in/files/sidebar/panels';
import {replaceSelection} from '@plaatfm/core/store/selection_store';
import {useSelection} from '@/hooks/selection';
import {closeSideBar, openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {isLinkPermission} from '@plaatfm/core/client/rest/shares';
import GtkBox from '@plaatfm/ui/GtkBox';
import {useServerUrl} from '@plaatfm/core/context/server';
import {fetchSharedByMe} from '@plaatfm/core/commands/remote/resource';
import {isSharedByMeRow, observeSharedByMeResources} from '@plaatfm/core/queries/servers/resource';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type {Database} from '@nozbe/watermelondb';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

function shareToResource(item: any): Resource {
    return {
        id: String(item.id),
        name: String(item.name ?? ''),
        path: `/${item.name ?? ''}`,
        type: item.folder ? 'folder' : 'file',
        size: Number(item.size ?? 0),
        mtime: String(item.lastModifiedDateTime ?? ''),
        mime: item.file?.mimeType,
        permissions: '',
        favorite: false,
    };
}

const linkExpiration = (item: any): string | undefined =>
    (item.permissions ?? []).find(isLinkPermission)?.expirationDateTime;

const DATE_FILTER_ITEMS = [
    {id: 'none', name: 'No expiration'},
    {id: 'soon', name: 'Expiring within 7 days'},
    {id: 'expired', name: 'Expired'},
];

function matchesDateFilter(expirationDateTime: string | undefined, filterId: string): boolean {
    if (filterId === 'none') return !expirationDateTime;
    if (!expirationDateTime) return false;
    const expires = new Date(expirationDateTime).getTime();
    if (filterId === 'expired') return expires < Date.now();
    if (filterId === 'soon') return expires >= Date.now() && expires <= Date.now() + 7 * 24 * 60 * 60 * 1000;
    if (filterId.startsWith('range:')) {
        const [from, to] = filterId.slice('range:'.length).split('-');
        const fromMs = new Date(from).getTime();
        const toMs = new Date(`${to}T23:59:59`).getTime();
        return expires >= fromMs && expires <= toMs;
    }
    return true;
}

// The via-link list observes the same database rows fetchSharedByMe writes
// as the with-others list (mattermost-mobile's connector pattern): a link
// created or removed over SSE refetches into the DB and the open view updates
// without a reload (spec 22.4). Candidate rows are filtered through
// isSharedByMeRow and narrowed to link permissions from the raw payload.
function SharesViaLinkInner({resourceModels}: {resourceModels: ResourceModel[]}) {
    const serverUrl = useServerUrl();
    const [isLoading, setIsLoading] = useState(!resourceModels.length);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState<unknown>();
    const load = useCallback(async () => {
        setIsFetching(true);
        const result = await fetchSharedByMe(serverUrl);
        if ('error' in result && result.error) {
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
    const owner = 'shares:via-link';
    const {resources: selectionResources} = useSelection(owner);
    const [dateFilter, setDateFilter] = useState<{id: string; name: string} | undefined>();

    const linkItems = resourceModels
        .filter(isSharedByMeRow)
        .map((model) => safeParseJSON<any>(model.rawJson))
        .filter(Boolean)
        .filter((item: any) => (item.permissions ?? []).some(isLinkPermission));
    const items = dateFilter
        ? linkItems.filter((item: any) => matchesDateFilter(linkExpiration(item), dateFilter.id))
        : linkItems;
    const resources = items.map(shareToResource);
    const panels = useSideBarPanels({resources: selectionResources});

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
                    root='Shared via link'
                    path='/'
                    onNavigate={() => {}}
                    navigation={SharesNavigation}
                    viewPoint={APP_FILES_FOLDER_VIEWS_SHARED_VIA_LINK}
                />
                <GtkBox className='flex-row px-4 pb-2'>
                    <DateFilter
                        filterLabel='Expires'
                        items={DATE_FILTER_ITEMS}
                        selectedItem={dateFilter}
                        onSelectionChange={(item) => setDateFilter(item as {id: string; name: string} | undefined)}
                    />
                </GtkBox>
                {isLoading ? (
                    <GtkBox className='flex-1 items-center justify-center'>
                        <AdwSpinner />
                    </GtkBox>
                ) : (
                    <ResourceList
                        owner={owner}
                        viewPoint={APP_FILES_FOLDER_VIEWS_SHARED_VIA_LINK}
                        resources={resources}
                        loading={false}
                        refreshing={isFetching && !isLoading}
                        onRefresh={load}
                        onOpen={(resource) => replaceSelection(owner, [resource])}
                        onAct={(resources) => replaceSelection(owner, resources)}
                    />
                )}
            </GtkBox>
        </DetailsPane>
    );
}

const enhanceResources = withObservables([], ({database}: {database: Database}) => ({
    resourceModels: observeSharedByMeResources(database),
}));

export default withDatabase(enhanceResources(SharesViaLinkInner));
