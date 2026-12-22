import {usePathname} from 'expo-router';
import ItemFilterInline from '@/components/ItemFilterInline';
import {setSharesVisibility} from '@plaatfm/core/store/prefs_store';
import {usePrefs} from '@/hooks/prefs';
import {clearSelection, getActiveOwner} from '@plaatfm/core/store/selection_store';
import {navigateToPath} from '@plaatfm/core/utils/navigation';

/**
 * SharesNavigation.vue as an Adwaita view switcher: a linked group in the
 * header bar's location slot, where the path bar sits elsewhere — for Shares
 * the view *is* the location.
 */
const NAV_ITEMS = [
    {name: '/files/shares/with-me', label: 'Shared with me'},
    {name: '/files/shares/with-others', label: 'Shared with others'},
    {name: '/files/shares/via-link', label: 'Shared via link'},
];

export default function SharesNavigation() {
    const pathname = usePathname();

    return (
        <ItemFilterInline
            filterOptions={NAV_ITEMS}
            activeOption={pathname}
            onToggleFilter={(option) => navigateToPath(option.name)}
        />
    );
}

const VISIBILITY_OPTIONS = [
    {name: 'visible', label: 'Shares'},
    {name: 'hidden', label: 'Hidden Shares'},
];

/** The Shares / Hidden Shares filter, in the header bar's end slot. */
export function SharesVisibilityFilter() {
    const {sharesVisibility} = usePrefs();

    return (
        <ItemFilterInline
            filterOptions={VISIBILITY_OPTIONS}
            activeOption={sharesVisibility}
            onToggleFilter={(option) => {
                setSharesVisibility(option.name as 'visible' | 'hidden');
                clearSelection(getActiveOwner());
            }}
        />
    );
}
