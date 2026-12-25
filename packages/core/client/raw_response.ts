// Raw WebDAV/network response shape. DAV requests are routed through the
// network client (see NetworkManager.fetchDavWithRefresh) rather than global fetch.
export type RawClientResponse = {
    ok: boolean;
    code: number;
    headers: Record<string, string>;
    data?: unknown;
};

/**
 * Raw-body read (binary/ranged) the JSON/text network client cannot represent.
 * The caller supplies the request headers from the client, and the bytes are
 * consumed directly.
 */
export async function fetchRaw(url: string, init?: RequestInit): Promise<Response> {
    return fetch(url, init);
}
