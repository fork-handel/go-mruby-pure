import type {SessionCredentials} from 'react-native-matrix';

import {discoverHomeserver} from './discovery';

/**
 * The sign-in of the launch: the host's access token for a short JWT of the same user (app-store2's /matrix/session),
 * which the homeserver takes as an org.matrix.login.jwt. The user is the JWT's `sub`, and the homeserver creates the
 * account on first sight.
 */
export async function login(accessToken: string): Promise<SessionCredentials> {
    const session = await fetch('/matrix/session', {
        method: 'POST',
        headers: {authorization: `Bearer ${accessToken}`},
    });
    if (!session.ok) {
        throw new Error(`Matrix sign-in failed (${session.status}): ${await session.text()}`);
    }
    const {token, server_name: serverName} = (await session.json()) as {
        token: string;
        server_name: string;
    };

    const baseUrl = await discoverHomeserver(serverName);
    const response = await fetch(`${baseUrl}/_matrix/client/v3/login`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            type: 'org.matrix.login.jwt',
            token,
            initial_device_display_name: 'plaat.fm chat',
        }),
    });
    if (!response.ok) {
        throw new Error(`Login failed (HTTP ${response.status}). ${await response.text()}`);
    }

    const body = (await response.json()) as {
        user_id: string;
        access_token: string;
        device_id: string;
    };
    // The device id is kept because encryption keys belong to a device: without it the session cannot enable crypto.
    return {
        baseUrl,
        accessToken: body.access_token,
        userId: body.user_id,
        deviceId: body.device_id,
    };
}
