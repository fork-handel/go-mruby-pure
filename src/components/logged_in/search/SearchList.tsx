import AdwStatusPage from '@/components/adw/AdwStatusPage';
import {FlashList} from '@shopify/flash-list';
import {RefreshControl} from 'react-native';
import AdwSpinner from '@/components/adw/AdwSpinner';
import ResourcePreview from '@/components/logged_in/search/ResourcePreview';
import Pagination from '@/components/Pagination';
import type {Resource} from '@/api/rest/webdav';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

/**
 * Ported from web-app-search/src/views/List.vue's results list, rendering
 * each row with ResourcePreview.tsx (the port of web-pkg's
 * Search/ResourcePreview.vue). Both native search route trees —
 * `/search/list/:page?` (web-app-search's own portal) and
 * `/files/search/list/:page?` (the files app's search results) — render
 * this component so the "results + optional pager" piece isn't duplicated
 * between them; each tree still owns its own header chrome (SearchBar vs
 * AppBar) and click wiring (an action sheet vs the files sidebar selection),
 * since those differ by host.
 *
 * Unlike files/ResourceList.tsx (which this used to delegate to), rows here
 * carry no checkbox — the ported ResourcePreview has none either, same as
 * web's version — so `onSelectionChange` is accepted for API compatibility
 * with existing callers but never invoked; those callers already select via
 * `onOpen`/`onAct` themselves.
 */
export default function SearchList({
    resources,
    loading,
    refreshing,
    onRefresh,
    onOpen,
    onAct,
    onSelectionChange: _onSelectionChange,
    pagination,
}: {
    resources: Resource[];
    loading?: boolean;
    refreshing?: boolean;
    onRefresh?: () => void;
    onOpen: (resource: Resource) => void;
    onAct: (resources: Resource[]) => void;
    onSelectionChange?: (resources: Resource[]) => void;
    /** Present only where the host wants an in-list pager row rendered. */
    pagination?: {
        pages: number;
        currentPage: number;
        onPageChange: (page: number) => void;
    };
}) {
    if (loading) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }

    return (
        <>
            <FlashList
                // So an empty list still gives AdwStatusPage a box to centre in.
                contentContainerStyle={{flexGrow: 1}}
                data={resources}
                keyExtractor={(item) => item.id}
                refreshControl={
                    onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined
                }
                ListEmptyComponent={<AdwStatusPage icon='search' title='No resources found.' />}
                renderItem={({item}) => (
                    <ResourcePreview resource={item} onPress={() => onOpen(item)} onLongPress={() => onAct([item])} />
                )}
            />
            {pagination ? (
                <Pagination
                    pages={pagination.pages}
                    currentPage={pagination.currentPage}
                    onPageChange={pagination.onPageChange}
                />
            ) : null}
        </>
    );
}
