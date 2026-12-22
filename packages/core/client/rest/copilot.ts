/** Resolve a copilot runtime URL against the server base URL. */
export function resolveCopilotUrl(serverUrl: string, runtimeUrl: string) {
    if (runtimeUrl.startsWith('http')) {
        return runtimeUrl;
    }
    return `${serverUrl.replace(/\/+$/, '')}${runtimeUrl}`;
}
