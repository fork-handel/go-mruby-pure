import type {AppMenuItemExtension} from '@plaatfm/extension-system/extension-types';

/**
 * The app menu in the two halves it is drawn in: somewhere to work, then the
 * entries that configure the client. Highest priority first within each, ties
 * broken by label, which is the order every menu over this point already used.
 */
export function appMenuSections(items: readonly AppMenuItemExtension[]) {
    const sorted = [...items].sort(
        (a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.label().localeCompare(b.label()),
    );
    return {
        apps: sorted.filter((item) => item.section !== 'settings'),
        settings: sorted.filter((item) => item.section === 'settings'),
    };
}
