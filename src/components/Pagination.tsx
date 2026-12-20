import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Port of web-pkg/src/components/Pagination.vue. Web renders `oc-pagination`
 * (a row of numbered links built from `currentRoute`) and scrolls
 * `.files-view-wrapper` to the top on page change; there is no router query
 * string or scrollable DOM node to reach for here, so page changes go through
 * `onPageChange` and the caller scrolls its own list (e.g. a FlatList ref).
 */
export default function Pagination({
    pages,
    currentPage,
    onPageChange,
}: {
    pages: number;
    currentPage: number;
    onPageChange: (page: number) => void;
}) {
    if (pages <= 1) return null;

    // maxDisplayed: 3, centered on the current page — mirrors oc-pagination.
    const start = Math.max(1, Math.min(currentPage - 1, pages - 2));
    const numbers = Array.from({length: Math.min(3, pages)}, (_, i) => start + i);

    return (
        <GtkBox className='my-2 flex-row items-center justify-center gap-1'>
            <GtkButton disabled={currentPage <= 1} onPress={() => onPageChange(currentPage - 1)} className='px-2 py-1'>
                <GtkLabel className={currentPage <= 1 ? '' : ''}>‹</GtkLabel>
            </GtkButton>
            {numbers.map((page) => (
                <GtkButton
                    key={page}
                    onPress={() => onPageChange(page)}
                    className={`min-w-8 items-center rounded-md px-2 py-1 ${page === currentPage ? '' : ''}`}
                >
                    <GtkLabel className={page === currentPage ? '' : ''}>{page}</GtkLabel>
                </GtkButton>
            ))}
            <GtkButton
                disabled={currentPage >= pages}
                onPress={() => onPageChange(currentPage + 1)}
                className='px-2 py-1'
            >
                <GtkLabel className={currentPage >= pages ? '' : ''}>›</GtkLabel>
            </GtkButton>
        </GtkBox>
    );
}
