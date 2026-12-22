// Web stand-in for the session attributes manager. The native client collects
// these values (device identifiers, jailbreak state, Wi-Fi SSID) and attaches
// them to requests; a browser exposes none of that, so every call is a no-op.
export class SessionAttributesManagerSingleton {
    syncStaticValues = async (): Promise<void> => {};

    refreshManifest = async (_serverUrl: string): Promise<void> => {};

    removeServer = (_serverUrl: string): void => {};

    getEnabledServers = (): string[] => [];

    upsertManifestField = (_serverUrl: string, _field: SAField): void => {};

    removeManifestField = (_serverUrl: string, _name: string): void => {};
}

const SessionAttributesManager = new SessionAttributesManagerSingleton();
export default SessionAttributesManager;
