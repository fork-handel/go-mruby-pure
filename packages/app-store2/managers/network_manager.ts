import type {Api} from '@/client/tasks/api';
import type {JmapApi} from '@/client/contacts/api';

/**
 * The Vikunja clients, one per launched user/database (`dbKey`), mirroring the
 * root app's `NetworkManager.getClient(serverUrl)`: remote commands resolve
 * their client here instead of receiving it from the UI. Registration happens
 * where the session is established (login / launch wiring), once per user.
 */
class NetworkManagerSingleton {
    private readonly clients = new Map<string, Api>();
    private readonly jmapClients = new Map<string, JmapApi>();

    setClient = (dbKey: string, client: Api): void => {
        this.clients.set(dbKey, client);
    };

    getClient = (dbKey: string): Api => {
        const client = this.clients.get(dbKey);
        if (!client) {
            throw new Error(`No Vikunja client registered for "${dbKey}"`);
        }
        return client;
    };

    hasClient = (dbKey: string): boolean => this.clients.has(dbKey);

    removeClient = (dbKey: string): void => {
        this.clients.delete(dbKey);
    };

    setJmapClient = (dbKey: string, client: JmapApi): void => {
        this.jmapClients.set(dbKey, client);
    };

    getJmapClient = (dbKey: string): JmapApi => {
        const client = this.jmapClients.get(dbKey);
        if (!client) {
            throw new Error(`No JMAP client registered for "${dbKey}"`);
        }
        return client;
    };

    hasJmapClient = (dbKey: string): boolean => this.jmapClients.has(dbKey);

    removeJmapClient = (dbKey: string): void => {
        this.jmapClients.delete(dbKey);
    };
}

const NetworkManager = new NetworkManagerSingleton();
export default NetworkManager;
