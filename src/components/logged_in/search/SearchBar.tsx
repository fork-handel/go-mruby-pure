import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkSearchBar from '@/components/adw/GtkSearchBar';

/**
 * Ported from web-app-search/src/portals/SearchBar.vue, reduced to the
 * portion the native list screen owns directly: the term input and a result
 * count. Native screens keep `term` as local state instead of reading a
 * route `?q=` on every keystroke — see SearchBarFilter.tsx's note on why.
 */
export default function SearchBar({
    value,
    onChangeText,
    resultCount,
}: {
    value: string;
    onChangeText: (text: string) => void;
    /** Omit while there's nothing to count yet (e.g. before the first fetch settles). */
    resultCount?: number;
}) {
    return (
        <GtkBox className='px-3.5 pb-1.5 pt-2.5'>
            <GtkSearchBar
                value={value}
                onChangeText={onChangeText}
                placeholder='Search files'
                accessibilityLabel='Search files'
                autoFocus
            />
            {value.trim() && resultCount !== undefined ? (
                <GtkLabel className='px-3.5 pb-2'>
                    {resultCount} result{resultCount === 1 ? '' : 's'} for “{value}”
                </GtkLabel>
            ) : null}
        </GtkBox>
    );
}
