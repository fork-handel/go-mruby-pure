import {Link} from 'expo-router';

import AdwSidebarItem from '@/components/adw/AdwSidebarItem';
import type {IconName} from '@/components/adw/GtkImage';

/**
 * Port of SidebarNavItem.vue, as one AdwSidebarItem.
 *
 * `asChild` forwards `href`, `role` and `onPress` to the first child, and that
 * child has to be the element the press lands on: with a Pressable of our own
 * wrapped around the item, the inner one took the press, Link's handler never
 * ran, and the anchor navigated for real -- a full page load.
 *
 * An item that carries its own `onPress` is a framed app's: pressing it is a
 * message to that app (IframeApp's contribute binds it to the app's
 * activate()), so there is nothing for the host to route to and no Link.
 */
export default function SidebarNavItem({
    name,
    icon,
    href,
    active = false,
    count,
    onPress,
}: {
    name: string;
    icon?: IconName;
    href?: string;
    active?: boolean;
    count?: number;
    onPress?: () => void;
}) {
    // The item is addressed by its human name (`testID`, and as its
    // accessible label so the icon glyph doesn't pollute the name the
    // e2e suite resolves it by).
    const item = (
        <AdwSidebarItem
            testID={name}
            accessibilityLabel={name}
            icon={icon ?? 'dot'}
            label={name}
            count={count}
            selected={active}
            onPress={onPress}
            {...(active ? {'aria-current': 'page' as const} : {})}
        />
    );

    if (!href || onPress) return item;

    return (
        <Link href={href} asChild>
            <AdwSidebarItem
                testID={name}
                accessibilityLabel={name}
                icon={icon ?? 'dot'}
                label={name}
                count={count}
                selected={active}
                accessibilityRole='link'
                {...(active ? {'aria-current': 'page' as const} : {})}
            />
        </Link>
    );
}
