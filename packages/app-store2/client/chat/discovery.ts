/**
 * Client-server discovery (Matrix spec, "Server discovery"): the client API of a homeserver is not necessarily at the
 * server name, so it is asked at https://<server name>/.well-known/matrix/client, and what it names is checked by
 * asking that address which versions of the API it speaks.
 */
export async function discoverHomeserver(serverName: string): Promise<string> {
    const res = await fetch(`https://${serverName}/.well-known/matrix/client`);
    if (!res.ok) {
        throw new Error(`${serverName} has no Matrix discovery (${res.status} at /.well-known/matrix/client)`);
    }
    const baseUrl: unknown = (await res.json())['m.homeserver']?.base_url;
    if (typeof baseUrl !== 'string' || !baseUrl) {
        throw new Error(`The discovery of ${serverName} names no homeserver`);
    }

    const url = baseUrl.replace(/\/+$/, '');
    const versions = await fetch(`${url}/_matrix/client/versions`);
    if (!versions.ok) {
        throw new Error(`${url} is not a Matrix homeserver (${versions.status} at /_matrix/client/versions)`);
    }
    return url;
}
