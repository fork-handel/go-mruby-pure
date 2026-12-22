import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';

export type ScienceMeshInviteToken = {
    token: string;
    description?: string;
    expiration?: number;
    invite_link?: string;
};

export type ScienceMeshRemoteUser = {
    display_name: string;
    idp: string;
    user_id: string;
    mail: string;
};

export type ScienceMeshDirectoryServer = {
    displayName: string;
    url: string;
    inviteAcceptDialog?: string;
};

export type ScienceMeshDirectoryService = {
    federation: string;
    servers: ScienceMeshDirectoryServer[];
};

export type ScienceMeshDiscoverResponse = {
    inviteAcceptDialog: string;
};

export interface ClientScienceMeshMix {
    generateScienceMeshInvite: (description?: string) => Promise<ScienceMeshInviteToken>;
    listScienceMeshInvites: () => Promise<ScienceMeshInviteToken[]>;
    acceptScienceMeshInvite: (token: string, providerDomain: string) => Promise<void>;
    findAcceptedScienceMeshUsers: () => Promise<ScienceMeshRemoteUser[]>;
    deleteAcceptedScienceMeshUser: (idp: string, userId: string) => Promise<void>;
    listScienceMeshFederations: () => Promise<ScienceMeshDirectoryService[]>;
    discoverScienceMeshProvider: (domain: string) => Promise<ScienceMeshDiscoverResponse>;
}

const parseJsonOrResponse = async <T>(value: unknown, fallback: T): Promise<T> => {
    if (
        value &&
        typeof value === 'object' &&
        typeof (value as Response).json === 'function' &&
        typeof (value as Response).status === 'number'
    ) {
        return ((await (value as Response).json().catch(() => fallback)) as T) ?? fallback;
    }
    return (value as T) ?? fallback;
};

const ClientScienceMesh = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        generateScienceMeshInvite = async (description?: string): Promise<ScienceMeshInviteToken> => {
            return this.post<ScienceMeshInviteToken>(`${this.getBaseUrl()}/sciencemesh/generate-invite`, {
                body: {description: description || undefined},
            });
        };

        listScienceMeshInvites = async (): Promise<ScienceMeshInviteToken[]> => {
            const res = await this.get<unknown>(`${this.getBaseUrl()}/sciencemesh/list-invite`);
            return parseJsonOrResponse<ScienceMeshInviteToken[]>(res, []);
        };

        acceptScienceMeshInvite = async (token: string, providerDomain: string): Promise<void> => {
            await this.post(`${this.getBaseUrl()}/sciencemesh/accept-invite`, {
                body: {token, providerDomain},
            });
        };

        findAcceptedScienceMeshUsers = async (): Promise<ScienceMeshRemoteUser[]> => {
            const res = await this.get<unknown>(`${this.getBaseUrl()}/sciencemesh/find-accepted-users`);
            return parseJsonOrResponse<ScienceMeshRemoteUser[]>(res, []);
        };

        deleteAcceptedScienceMeshUser = async (idp: string, userId: string): Promise<void> => {
            await this.delete(`${this.getBaseUrl()}/sciencemesh/delete-accepted-user`, {
                body: {idp, user_id: userId},
            });
        };

        listScienceMeshFederations = async (): Promise<ScienceMeshDirectoryService[]> => {
            const res = await this.get<unknown>(`${this.getBaseUrl()}/sciencemesh/federations`);
            return parseJsonOrResponse<ScienceMeshDirectoryService[]>(res, []);
        };

        discoverScienceMeshProvider = async (domain: string): Promise<ScienceMeshDiscoverResponse> => {
            return this.post<ScienceMeshDiscoverResponse>(`${this.getBaseUrl()}/sciencemesh/discover`, {
                body: {domain},
            });
        };
    };

export default ClientScienceMesh;
