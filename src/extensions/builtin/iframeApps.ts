import {getAppInfo} from '@/store/apps_store';
import {APP_RUNTIME_HEADER_APP_MENU} from '@/extension-system/extension-points';
import {getIframeAppsList} from '@/store/iframe_apps_store';
import {registerExtension, type Extension} from '@/extension-system/extension-types';
import type {IconName} from '@/components/adw/GtkImage';

/** Not ready to be reachable yet; the server still lists them. */
const HIDDEN = ['mail', 'matrix', 'operaton'];

/**
 * Registered by this file:
 *
 * app.${app.id}.menuItem  appMenuItem  app.runtime.header.app-menu
 */
export function registerIframeApps() {
    return registerExtension(
        ...getIframeAppsList().
            filter((app) => !HIDDEN.includes(app.id)).
            map((app): Extension => {
                const info = getAppInfo(app.id);
                return {
                    id: `app.${app.id}.menuItem`,
                    type: 'appMenuItem',
                    extensionPointIds: [APP_RUNTIME_HEADER_APP_MENU],
                    label: () => info?.name ?? app.id,
                    icon: info?.icon as IconName,
                    color: info?.color,
                    href: `/${app.id}`,
                };
            }),
    );
}
