import {useQuickActionRouting} from 'expo-quick-actions/router';

/**
 * Routes the Home Screen long-press shortcuts on their `params.href`. The
 * items themselves are declared to the expo-quick-actions plugin in app.json,
 * which writes them into Info.plist -- setting them at runtime instead would
 * leave a freshly installed app with no shortcuts until its first launch.
 */
export default function AppQuickActions() {
    // Has to sit under the (logged_in) layout, not the root one: it navigates, and the
    // root has nothing to navigate within yet.
    useQuickActionRouting();

    return null;
}
