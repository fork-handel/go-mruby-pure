import {Redirect, Slot, usePathname} from 'expo-router';

/**
 * The three shares views are siblings, not a nested UI: their tab strip lives in
 * each view's AppBar (`#navigation` in AppBar.vue), so this layout only routes.
 * Rendering the tabs here would nest each view — and its sidebar — beneath them.
 */
export default function SharesLayout() {
    const pathname = usePathname();

    // The sidebar nav links at bare /files/shares, which has no screen of its own.
    if (pathname === '/files/shares') {
        return <Redirect href='/files/shares/with-me' />;
    }

    return <Slot />;
}
