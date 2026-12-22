import {APP_RUNTIME_HEADER_APP_MENU} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import AppTemplate from '@/screens/logged_in/admin-settings/AppTemplate';
import RequireAbility from '@/screens/logged_in/admin-settings/RequireAbility';
import ExtensionsList, {type ExtensionInfo} from '@/screens/logged_in/admin-settings/extensions/ExtensionsList';

/**
 * Extensions.vue: the installed-apps table. Vue reads `configStore.externalApps`
 * (each app's manifest + whether its dynamic import failed) — this app has no
 * such module-loading step, so the equivalent app list is the app-menu
 * registry (extensions/apps.ts' `appMenuItems`): every entry always "loaded"
 * successfully, since it is registered synchronously rather than fetched.
 */
function AdminApps() {
    const {appMenuItem: apps} = useExtensionPoint(APP_RUNTIME_HEADER_APP_MENU);

    const extensions: ExtensionInfo[] = apps.map((app) => ({
        name: app.label(),
        icon: app.icon,
        loaded: true,
    }));

    return (
        <AppTemplate>
            <ExtensionsList extensions={extensions} />
        </AppTemplate>
    );
}

export default function Guarded() {
    return (
        <RequireAbility action='read-all' subject='Setting'>
            <AdminApps />
        </RequireAbility>
    );
}
