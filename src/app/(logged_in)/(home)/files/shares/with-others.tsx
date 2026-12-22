import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import ErrorScreen from '@/components/ErrorScreen';
import {APP_FILES_FOLDER_VIEWS_SHARED_WITH_OTHERS} from '@plaatfm/extension-system/extension-points';
import {useCallback, useEffect, useMemo, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AppBar from '@/screens/logged_in/files/AppBar';
import SharesNavigation from '@/screens/logged_in/files/SharesNavigation';
import ResourceList from '@/screens/logged_in/files/ResourceList';
import SideBar from '@/components/shell/SideBar';
import DetailsPane from '@/components/shell/DetailsPane';
import ItemFilter from '@/components/ItemFilter';
import {useSideBarPanels} from '@/screens/logged_in/files/sidebar/panels';
import {replaceSelection} from '@plaatfm/core/store/selection_store';
import {useSelection} from '@/hooks/selection';
import {openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {toCollaboratorShare, type CollaboratorShare} from '@plaatfm/core/client/rest/shares';
import GtkBox from '@plaatfm/ui/GtkBox';
import {useServerUrl} from '@plaatfm/core/context/server';
import {fetchSharedByMe} from '@plaatfm/core/commands/remote/resource';
import {fetchRoleDefinitions} from '@plaatfm/core/commands/remote/role';
import {observeRoleDefinitions} from '@plaatfm/core/queries/servers/role';
import {isSharedByMeRow, observeSharedByMeResources} from '@plaatfm/core/queries/servers/resource';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type {UnifiedRoleDefinition} from '@plaatfm/core/client/rest/types';

import type {Database} from '@nozbe/watermelondb';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

type RoleOption = {id: string; name: string};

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
        sharedWith: (item.permissions ?? [])
            .map((p: any) => toCollaboratorShare(p))
            .filter((c: CollaboratorShare | undefined): c is CollaboratorShare => !!c)
            .map((c: CollaboratorShare) => ({...c.sharedWith, shareType: c.shareType})),
    };
}

// The with-others list observes the database rows fetchSharedByMe writes
// (mattermost-mobile's connector pattern, as in the with-me list): a share
// created or removed over SSE refetches into the DB and the open view updates
// without a reload (spec 22.4). Outgoing items are the owner's own resources,
// so the candidate rows are filtered through isSharedByMeRow (a non-empty
// Graph permissions array, no jail remote item) and mapped from the raw
// payload, which carries the permissions the role filter and sharedWith list
// render from.
function SharesWithOthersInner({
    resourceModels,
    roleDefinitions,
}: {
    resourceModels: ResourceModel[];
    roleDefinitions: UnifiedRoleDefinition[];
}) {
    const serverUrl = useServerUrl();
    const [isLoading, setIsLoading] = useState(!resourceModels.length);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState<unknown>();
    // Roles are observed (observeRoleDefinitions injected below); fetchRoleDefinitions
    // fires here as its sync trigger alongside the shared-by-me sync.
    const load = useCallback(async () => {
        setIsFetching(true);
        void fetchRoleDefinitions(serverUrl);
        const shared = await fetchSharedByMe(serverUrl);
        if (shared.error) {
            setError(shared.error);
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
    const owner = 'shares:with-others';
    const {resources: selectionResources} = useSelection(owner);
    const [roleFilter, setRoleFilter] = useState<RoleOption[]>([]);

    const items = resourceModels
        .filter(isSharedByMeRow)
        .map((model) => safeParseJSON<any>(model.rawJson))
        .filter(Boolean)
        .filter((item: any) => !(item.permissions ?? []).some((p: any) => p.link));

    const roleOptions: RoleOption[] = useMemo(() => {
        const ids = new Set<string>();
        items.forEach((item: any) =>
            (item.permissions ?? []).forEach((p: any) => (p.roles ?? []).forEach((id: string) => ids.add(id))),
        );
        return [...ids].map((id) => ({id, name: roleDefinitions.find((r) => r.id === id)?.displayName ?? id}));
    }, [items, roleDefinitions]);

    const filteredItems = roleFilter.length
        ? items.filter((item: any) =>
              (item.permissions ?? []).some((p: any) =>
                  (p.roles ?? []).some((id: string) => roleFilter.some((f) => f.id === id)),
              ),
          )
        : items;

    const resources = filteredItems.map(shareToResource);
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
                    root='Shared with others'
                    path='/'
                    onNavigate={() => {}}
                    navigation={SharesNavigation}
                    viewPoint={APP_FILES_FOLDER_VIEWS_SHARED_WITH_OTHERS}
                />
                {roleOptions.length > 0 ? (
                    <GtkBox className='flex-row px-4 pb-2'>
                        <ItemFilter
                            filterLabel='Role'
                            items={roleOptions}
                            selectedItems={roleFilter}
                            onSelectionChange={(items) => setRoleFilter(items as RoleOption[])}
                            allowMultiple
                        />
                    </GtkBox>
                ) : null}
                {isLoading ? (
                    <GtkBox className='flex-1 items-center justify-center'>
                        <AdwSpinner />
                    </GtkBox>
                ) : (
                    <ResourceList
                        owner={owner}
                        viewPoint={APP_FILES_FOLDER_VIEWS_SHARED_WITH_OTHERS}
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
    roleDefinitions: observeRoleDefinitions(database),
}));

export default withDatabase(enhanceResources(SharesWithOthersInner));
