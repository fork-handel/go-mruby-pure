// Native (iOS/Android): the real TurboModule-backed client.
//
// Metro resolves `index.web.ts` for web instead. The package registers native
// modules at import time (`TurboModuleRegistry.get("ApiClient")`), which is
// undefined in a browser and crashes the bundle on load.
export {
    getOrCreateAPIClient,
    removeSessionAttributesField,
    removeSessionAttributesServer,
    RetryTypes,
    setSessionAttributesEnabled,
    setSessionAttributesManifest,
    setSessionAttributesStableValues,
    upsertSessionAttributesField,
} from '@mattermost/react-native-network-client';

// Types are platform-identical; re-exported here so app code imports the
// network-client surface from plaat.fm's wrapper, not the package directly
// (mirrors index.web.ts).
export type {
    APIClientConfiguration,
    APIClientErrorEvent,
    APIClientErrorEventHandler,
    APIClientInterface,
    ClientHeaders,
    ClientResponse,
    ClientResponseMetrics,
    ProgressPromise,
    RequestOptions,
    UploadRequestOptions,
} from '@mattermost/react-native-network-client';
