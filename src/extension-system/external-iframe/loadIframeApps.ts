import {
    getIframeAppConfig,
    getIframeApps,
} from '@/extension-system/external-iframe/api/iframeApps';
import {registerContributions} from '@/extension-system/external-iframe/externalContributions';
import {setIframeAppsList, getIframeAppsList} from '@/store/iframe_apps_store';
import {registerApp} from '@/store/apps_store';
import {registerIframeApps} from '@/extensions/builtin/iframeApps';
import DatabaseManager from '@/database/manager';

/**
 * The iframe apps the server offers. `/api/apps` says only which exist and
 * where; each app's own `config` is its manifest -- `appInfo` plus what it
 * contributes -- fetched before any frame is opened, which is what keeps its
 * menus and panes from being blank until it loads.
 *
 * One app failing is its own problem, not the list's.
 */
export async function loadIframeApps(serverUrl?: string) {
    const resolvedServerUrl = serverUrl ?? (await DatabaseManager.getActiveServerUrl());
    if (!resolvedServerUrl) {
        setIframeAppsList([]);
        registerIframeApps();
        return getIframeAppsList();
    }

    const served = await getIframeApps(resolvedServerUrl);

    const loaded = await Promise.all(
        served.map(async (app) => {
            try {
                const manifest = await getIframeAppConfig(app, resolvedServerUrl);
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

    setIframeAppsList(loaded.filter((app) => app !== null));

    registerIframeApps();
    return getIframeAppsList();
}
