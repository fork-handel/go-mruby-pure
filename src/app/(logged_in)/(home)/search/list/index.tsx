import {useEffect, useState} from 'react';

import GtkBox from '@/components/adw/GtkBox';
import SearchBar from '@/components/logged_in/search/SearchBar';
import SearchList from '@/components/logged_in/search/SearchList';
import {splitDriveId} from '@/components/logged_in/search/ResourcePreview';
import {openActions} from '@/extensions/files/components/sheets';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSearch} from '@/queries/useSearch';
import {navigateToSearch} from '@/utils/navigation';

const PAGE_SIZE = 30;
/**
 * search()'s `limit` is a hard cap, not an offset — there is no server-side
 * paging endpoint (see api/search.ts). This fetches a larger-than-one-page
 * batch and slices it client-side, same limitation [page].tsx inherits.
 */
const FETCH_LIMIT = PAGE_SIZE * 3;

/**
 * Ported from web-app-search/src/views/List.vue. Web picks the search result
 * renderer per `?provider=` (files/contacts/mail all register a `listSearch`
 * component); the only provider here is the files WebDAV REPORT search
 * (api/search.ts), so this always renders the files list. `term` is local
 * state rather than a route query string — see SearchBarFilter.tsx's note on
 * why native screens are fully controlled instead of reading `?q=`.
 */
export default function SearchListScreen() {
    const params = usePropsFromParams<{q?: string}>();
    const [term, setTerm] = useState(typeof params.q === 'string' ? params.q : String(params.q ?? ''));
    const {data, isLoading, search} = useSearch();

    useEffect(() => {
        const controller = new AbortController();
        void search(term, FETCH_LIMIT, controller.signal);
        return () => controller.abort();
    }, [term, search]);

    const resources = (data?.resources ?? []).slice(0, PAGE_SIZE);
    const totalResults = data?.totalResults ?? data?.resources.length ?? 0;
    const pages = Math.max(1, Math.min(3, Math.ceil((data?.resources.length ?? 0) / PAGE_SIZE)));

    return (
        <GtkBox className='flex-1'>
            <SearchBar value={term} onChangeText={setTerm} resultCount={term.trim() ? totalResults : undefined} />
            <SearchList
                resources={resources}
                loading={term.trim().length > 0 && isLoading}
                onOpen={(resource) => {
                    // A folder hit would need its driveAlias (not just id) to route
                    // into files/spaces — not resolved here, so folders only open
                    // their action sheet, same as a file.
                    const {driveId, path} = splitDriveId(resource);
                    openActions(driveId, path, [resource.id]);
                }}
                onAct={(items) => {
                    const {driveId, path} = splitDriveId(items[0]);
                    openActions(
                        driveId,
                        path,
                        items.map((r) => r.id),
                    );
                }}
                pagination={{
                    pages,
                    currentPage: 1,
                    onPageChange: (page) => navigateToSearch(term, page),
                }}
            />
        </GtkBox>
    );
}
