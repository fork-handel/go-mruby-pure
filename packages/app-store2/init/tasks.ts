import {signIn, vikunja} from '@/client/tasks/api';
import DatabaseManager from '@/database/manager';
import NetworkManager from '@/managers/network_manager';

/**
 * Tasks session establishment (root pattern: `init/` owns the transport):
 * exchange the launch token for a Vikunja session, register its client in
 * NetworkManager under the user's dbKey, and open that user's database.
 * Afterwards remote commands resolve both from managers by dbKey alone.
 */

let currentDbKey: string | null = null;
let currentOrigin = '*';

export const getTasksOrigin = (): string => currentOrigin;

export const getCurrentTasksDbKey = (): string => {
    if (!currentDbKey) throw new Error('Tasks session not initialized');
    return currentDbKey;
};

/** Who a Vikunja session is, from its token (a JWT). */
function userOf(token: string): string {
    const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return String(claims.id ?? claims.username);
}

export const initTasksSession = async (launchToken: string, origin?: string): Promise<string> => {
    if (origin) currentOrigin = origin;
    const session = await signIn(launchToken);
    const dbKey = `vikunja-${userOf(session.token)}`;
    NetworkManager.setClient(dbKey, vikunja(session));
    await DatabaseManager.initDatabase(dbKey);
    currentDbKey = dbKey;
    return dbKey;
};
