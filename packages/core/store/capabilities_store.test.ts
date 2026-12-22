import {
    canCheckForUpdates,
    canShare,
    getCapabilitiesState,
    getCapabilitiesSubject,
    serverEdition,
    serverVersion,
    setCapabilitiesState,
} from '@plaatfm/core/store/capabilities_store';

let counter = 0;
const newServer = () => `https://server-${++counter}.example`;

describe('capabilities_store', () => {
    it('defaults to null/empty per server', () => {
        const serverUrl = newServer();
        expect(getCapabilitiesState(serverUrl)).toEqual({capabilities: null, version: null});
        expect(serverEdition(serverUrl)).toBe('Community');
        expect(serverVersion(serverUrl)).toBe('—');
        expect(canShare(serverUrl)).toBe(true);
        expect(canCheckForUpdates(serverUrl)).toBe(false);
    });

    it('setCapabilitiesState merges and notifies for that server only', () => {
        const serverUrl = newServer();
        const other = newServer();
        const states: unknown[] = [];
        const sub = getCapabilitiesSubject(serverUrl).subscribe((s) => states.push(s));

        setCapabilitiesState(serverUrl, {
            capabilities: {
                files: {favorites: false},
                files_sharing: {api_enabled: false},
                core: {'check-for-updates': true},
            } as any,
        });
        setCapabilitiesState(serverUrl, {
            version: {edition: 'Enterprise', productversion: '2.0.0', string: '2.0.0'} as any,
        });

        expect(canShare(serverUrl)).toBe(false);
        expect(canCheckForUpdates(serverUrl)).toBe(true);
        expect(serverEdition(serverUrl)).toBe('Enterprise');
        expect(serverVersion(serverUrl)).toBe('2.0.0');
        expect(states).toHaveLength(3); // initial + 2 updates

        // Nothing leaked into another server's key.
        expect(getCapabilitiesState(other)).toEqual({capabilities: null, version: null});

        sub.unsubscribe();
    });

    it('does not emit a no-op write', () => {
        const serverUrl = newServer();
        setCapabilitiesState(serverUrl, {capabilities: {files: {tags: true}} as any});
        const seen: unknown[] = [];
        const sub = getCapabilitiesSubject(serverUrl).subscribe((s) => seen.push(s));

        setCapabilitiesState(serverUrl, {capabilities: getCapabilitiesState(serverUrl).capabilities});

        sub.unsubscribe();
        expect(seen).toHaveLength(1);
    });
});
