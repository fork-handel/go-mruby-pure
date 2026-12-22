import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import {fileClaims, type ServerApps} from '@plaatfm/core/queries/servers/apps';
import {logError} from '@plaatfm/core/utils/log';
import {registerUploadMenu} from '@plaatfm/extension-system/uploadMenu';

let contributionsHandler: (appId: string, contributions: unknown[]) => void = () => {};

/** The app registers what turns an external app's declared contributions into extensions; core cannot render them. */
export const setContributionsHandler = (handler: (appId: string, contributions: unknown[]) => void) => {
    contributionsHandler = handler;
};

/**
 * Mattermost's storeConfigAndLicense: persist what the server told us in the
 * server's database, then register what depends on it -- each app's
 * contributions, and the + New entries its file-type claims create.
 */
export async function storeApps(serverUrl: string, apps: ServerApps) {
    try {
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await operator.handleSystem({systems: [{id: SYSTEM_IDENTIFIERS.APPS, value: apps}], prepareRecordsOnly: false});

        for (const [id, {contributions}] of Object.entries(apps.manifests)) {
            if (Array.isArray(contributions)) {
                contributionsHandler(id, contributions);
            }
        }
        registerUploadMenu(fileClaims(apps));
        return {apps};
    } catch (error) {
        logError('storeApps', error);
        return {error};
    }
}
