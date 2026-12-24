// Raw WebDAV/network response shape. DAV requests are routed through the
// network client (see ClientBase.fetchDavWithRefresh) rather than global fetch.
export type RawClientResponse = {
    ok: boolean;
    code: number;
    headers: Record<string, string>;
    data?: unknown;
};
