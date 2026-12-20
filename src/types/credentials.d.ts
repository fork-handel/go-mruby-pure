type ServerCredential = {
    serverUrl: string;
    userId: string;
    token: string;
    preauthSecret?: string;

    // OIDC (OpenCloud): the access token above lives minutes; these renew it.
    refreshToken?: string;
    expiresAt?: number;
    clientId?: string;
};
