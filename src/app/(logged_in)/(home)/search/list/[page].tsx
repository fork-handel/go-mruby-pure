import {useEffect} from 'react';
import SearchList from '@/components/logged_in/search/SearchList';
import {splitDriveId} from '@/components/logged_in/search/ResourcePreview';
import {openActions} from '@/extensions/files/components/sheets';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSearch} from '@/queries/useSearch';
import {navigateToSearch} from '@/utils/navigation';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

const PAGE_SIZE = 30;
const FETCH_LIMIT = PAGE_SIZE * 3;

/**
 * Ported from web-app-search/src/views/List.vue's `?page=` navigation.
 * search()'s `limit` is a hard cap, not a real offset (see api/search.ts),
 * so — like index.tsx — this fetches a larger batch and slices it
 * client-side; page numbers beyond the batch will show nothing.
 */
export default function SearchListPage() {
    const {page, q} = usePropsFromParams<{page: string; q?: string}>();
    const pageNum = Math.max(1, Number(page) || 1);
    const term = typeof q === 'string' ? q : String(q ?? '');

    const {data, isLoading, search} = useSearch();
    useEffect(() => {
        const controller = new AbortController();
        void search(term, FETCH_LIMIT, controller.signal);
        return () => controller.abort();
    }, [term, search]);
    const all = data?.resources ?? [];
    const resources = all.slice((pageNum - 1) * PAGE_SIZE, pageNum * PAGE_SIZE);
    const pages = Math.max(1, Math.min(3, Math.ceil(all.length / PAGE_SIZE)));

    return (
        <GtkBox className='flex-1'>
            <GtkBox className='border-b p-3'>
                <GtkLabel className=''>Search results for “{term}”</GtkLabel>
                <GtkLabel className='mt-1'>
                    Page {pageNum} of {pages}
                </GtkLabel>
            </GtkBox>
            <SearchList
                resources={resources}
                loading={term.trim().length > 0 && isLoading}
                onOpen={(resource) => {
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
                    currentPage: pageNum,
                    onPageChange: (next) => navigateToSearch(term, next),
                }}
            />
        </GtkBox>
    );
}
