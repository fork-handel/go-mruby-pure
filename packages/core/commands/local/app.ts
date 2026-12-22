import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import {registerContributions} from '@/components/external-app/externalContributions';
import {fileClaims, type ServerApps} from '@plaatfm/core/queries/servers/apps';
import {logError} from '@plaatfm/core/utils/log';
import {registerUploadMenu} from '@plaatfm/extension-system/uploadMenu';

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
                registerContributions(id, contributions as never[]);
            }
        }
        registerUploadMenu(fileClaims(apps));
        return {apps};
    } catch (error) {
        logError('storeApps', error);
        return {error};
    }
}
