import {APP_NAVITEMS} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {usePathname} from 'expo-router';
import {useMemo} from 'react';
import {useModels} from '@/lib/external-app/models';

import {debug} from '@plaatfm/ui/debug';

const log = debug('plaat:render');

/**
 * Port of web-pkg's useNavItems: collect the active app's `sidebarNav`
 * extensions -- the point has already dropped the ones whose rule says no --
 * resolve active state, sort by (priority, label).
 *
 * A regular app's entries never move the host's url -- pressing one is a
 * message, and the app navigates inside its frame -- so the pathname can never
 * say which of them is current. The app says instead, by publishing its
 * current entry as `<appId>.activeNav` state.
 */
export function useNavItems(appId: string) {
    const {sidebarNav: items} = useExtensionPoint(APP_NAVITEMS);
    const pathname = usePathname();
    const current = useModels().value(`${appId}.activeNav`);
    log('useNavItems', appId, items.length, 'current', current);

    return useMemo(() => {
        const pathOf = (href: string) => href.split('?')[0];
        const score = (href: string) => {
            const p = pathOf(href);
            if (pathname === p) return p.length + 1000;
            if (pathname.startsWith(p + '/')) return p.length;
            return -1;
        };
        const mapped = items.map((i) => {
            const hrefs = [i.href, ...(i.activeFor ?? [])];
            const bestScore = Math.max(...hrefs.map(score));
            const activeByModel = current !== undefined && current !== null && (current === i.id || current === i.href);
            return {...i, name: i.label(), bestScore, activeByModel};
        });
        const best = Math.max(-1, ...mapped.map((m) => m.bestScore));
        return mapped
            .map(({bestScore, activeByModel, ...item}) => ({
                ...item,
                active: activeByModel || (bestScore >= 0 && bestScore === best),
            }))
            .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0) || a.name.localeCompare(b.name));
    }, [items, pathname, current]);
}
