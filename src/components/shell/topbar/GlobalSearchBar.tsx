import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import {cn} from '@plaatfm/ui/cn';
import GtkImage from '@plaatfm/ui/GtkImage';
import {useSearchBar} from '@/hooks/search_bar';
import {navigateToFilesSearch} from '@plaatfm/core/utils/navigation';
import {closeSearch, getSearchBar, toggleSearch} from '@plaatfm/core/store/search_bar_store';

export {
    closeSearch,
    getSearchBar,
    openSearch,
    setSearchTerm,
    toggleSearch,
} from '@plaatfm/core/store/search_bar_store';

export function submitSearch() {
    const term = getSearchBar().term.trim();
    if (!term) return;
    closeSearch();
    navigateToFilesSearch(term);
}

/**
 * Nautilus' "Search Everywhere": the toggle sits at the start of the sidebar
 * header, and pressing it replaces the whole content header with the search
 * entry — it is not a popover. The content header bar reads this state to do the swap.
 */
export default function GlobalSearchBar() {
    const {active} = useSearchBar();

    return (
        <GtkBox>
            <GtkButton
                testID='Search everywhere'
                accessibilityRole='button'
                accessibilityLabel='Search everywhere'
                accessibilityState={{expanded: active}}
                onPress={toggleSearch}
                className={cn('h-[34px] flex-row items-center justify-center gap-2', 'w-[34px] px-0', '', active && '')}
            >
                <GtkImage name='search' size={16} className={cn('')} />
            </GtkButton>
        </GtkBox>
    );
}
