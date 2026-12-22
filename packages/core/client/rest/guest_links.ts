import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';

import type {ClientResponse} from '@plaatfm/core/client/network_client';

/**
 * Guest link sessions (a share link to an external guest, verified by a
 * one-time token or a PIN). Ported from opencloud-web's
 * `web-client/src/graph/guestLinks`; the endpoints are under the
 * `org.libregraph` extension and the session itself is a cookie, which the
 * network client's session sends on every request.
 */
export type GuestLinkSession = {
    permissionId: string;
    expirationDateTime: string;
    /** The `Date` response header, missing cross-origin unless the server exposes it. */
    serverDateTime?: string;
};

export interface ClientGuestLinksMix {
    verifyGuestLinkToken: (token: string) => Promise<GuestLinkSession>;
    verifyGuestLinkPin: (pin: string, permissionId: string) => Promise<GuestLinkSession>;
    renewGuestLink: (permissionId: string) => Promise<any>;
    logoutGuestLink: () => Promise<any>;
}

const BASE = '/v1beta1/extensions/org.libregraph/guestLinks';

function sessionFrom(response: ClientResponse): GuestLinkSession {
    const session = (response.data ?? {}) as unknown as Omit<GuestLinkSession, 'serverDateTime'>;
    return {...session, serverDateTime: response.headers?.['date'] ?? response.headers?.['Date']};
}

const ClientGuestLinks = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        verifyGuestLinkToken = async (token: string) => {
            const response = (await this.doFetch(
                this.getGraphUrl(`${BASE}/verify/token`),
                {
                    method: 'post',
                    body: {token},
                },
                false,
            )) as ClientResponse;
            return sessionFrom(response);
        };

        verifyGuestLinkPin = async (pin: string, permissionId: string) => {
            // The browser sends the http-only nonce cookie set by renew; there is
            // no nonce parameter for the caller to pass.
            const response = (await this.doFetch(
                this.getGraphUrl(`${BASE}/verify/pin`),
                {
                    method: 'post',
                    body: {pin, permissionId},
                },
                false,
            )) as ClientResponse;
            return sessionFrom(response);
        };

        renewGuestLink = async (permissionId: string) => {
            return this.doFetch(this.getGraphUrl(`${BASE}/renew`), {
                method: 'post',
                body: {permissionId},
            });
        };

        logoutGuestLink = async () => {
            return this.doFetch(this.getGraphUrl(`${BASE}/logout`), {
                method: 'post',
            });
        };
    };

export default ClientGuestLinks;
