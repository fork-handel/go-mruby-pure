import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';

export type AppToken = {
    token: string;
    label?: string;
    created_date: string;
    expiration_date: string;
};

export interface ClientAuthAppMix {
    getAppTokens: () => Promise<AppToken[]>;
    createAppToken: (label: string, expiry: string) => Promise<AppToken>;
    deleteAppToken: (token: string) => Promise<void>;
}

const ClientAuthApp = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getAppTokens = async (): Promise<AppToken[]> => {
            return this.get<AppToken[]>(`${this.getBaseUrl()}/auth-app/tokens`);
        };

        createAppToken = async (label: string, expiry: string): Promise<AppToken> => {
            const params = new URLSearchParams({label, expiry});
            return this.doFetch(`${this.getBaseUrl()}/auth-app/tokens?${params.toString()}`, {
                method: 'post',
            }) as Promise<AppToken>;
        };

        deleteAppToken = async (token: string): Promise<void> => {
            const params = new URLSearchParams({token});
            await this.doFetch(`${this.getBaseUrl()}/auth-app/tokens?${params.toString()}`, {method: 'delete'});
        };
    };

export default ClientAuthApp;
