/**
 * The server to sign in to without asking: none on native, which is not served
 * from a server. Web: origin_server.web.ts.
 */
export function getOriginServerUrl(): string | undefined {
    return undefined;
}
