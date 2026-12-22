import DatabaseManager from '@plaatfm/core/database/manager';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';
import {getCurrentUserId} from '@plaatfm/core/queries/servers/system';
import {getUserById} from '@plaatfm/core/queries/servers/user';

const EMPTY_SESSION = {server: '', token: '', expiresAt: 0, user: '', refresh: ''};

/**
 * The GTK shell's MCP gateway calls the server's tools as the signed-in user,
 * so it needs the bearer this page is using. Absent anywhere else.
 *
 * Ported from the old valtio session's `publishToShell()` (src/state/session.ts).
 * The payload keys are the contract the shell reads.
 *
 * When credentials are gone (logout / account removal) this publishes an empty
 * session so the GTK shell does not keep a stale bearer.
 */
export async function publishSession(serverUrl: string) {
    try {
        const publish = (globalThis as {__plaatSession?: (s: unknown) => void}).__plaatSession;
        if (!publish) {
            return;
        }

        const credentials = await getServerCredentials(serverUrl);
        if (!credentials?.token) {
            publish(EMPTY_SESSION);
            return;
        }

        const server = DatabaseManager.serverDatabases[serverUrl]?.database;
        if (!server) {
            return;
        }

        const userId = await getCurrentUserId(server);
        if (!userId) {
            return;
        }

        const userRecord = await getUserById(server, userId);
        const user = userRecord?.onPremisesSamAccountName || userRecord?.id || '';
        if (!user) {
            return;
        }

        publish({
            server: serverUrl,
            token: credentials.token,
            expiresAt: credentials.expiresAt,
            // The shell stores the session for its sync supervisor, which keys an
            // account on a server *and* a user and destroys one missing either.
            user,
            refresh: credentials.refreshToken ?? '',
        });
    } catch {
        // Never block auth on the shell bridge.
    }
}
