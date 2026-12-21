import {
    getRegularAppConfig,
    getRegularApps,
} from '@plaatfm/extension-system/external-apps/api/regularApps';
import {registerContributions} from '@plaatfm/extension-system/external-apps/externalContributions';
import {setRegularAppsList, getRegularAppsList} from '@plaatfm/extension-system/external-apps/regularApps_store';
import {registerApp} from '@/store/apps_store';
import DatabaseManager from '@/database/manager';

/**
 * The regular apps the server offers. `/api/apps` says only which exist and
 * where; each app's own `config` is its manifest -- `appInfo` plus what it
 * contributes -- fetched before any frame is opened, which is what keeps its
 * menus and panes from being blank until it loads.
 *
 * One app failing is its own problem, not the list's.
 */
export async function loadRegularApps(serverUrl?: string) {
    const resolvedServerUrl = serverUrl ?? (await DatabaseManager.getActiveServerUrl());
    if (!resolvedServerUrl) {
        setRegularAppsList([]);
        return getRegularAppsList();
    }

    const served = await getRegularApps(resolvedServerUrl);

    const loaded = await Promise.all(
        served.map(async (app) => {
            try {
                const manifest = await getRegularAppConfig(app, resolvedServerUrl);
                if (!manifest?.appInfo) {
                    throw new Error('config has no appInfo');
                }
                registerApp({...manifest.appInfo, id: app.id});
                if (Array.isArray(manifest.extensions)) {
                    registerContributions(app.id, manifest.extensions as never[]);
                }
                return app;
            } catch (error) {
                // Its config IS its definition. Without one there is no app to
                // register -- a half-registered id would be an app nothing defined.
                console.warn(`[apps] dropping ${app.id}: no usable config`, error);
                return null;
            }
        }),
    );

    setRegularAppsList(loaded.filter((app) => app !== null));

    return getRegularAppsList();
}
