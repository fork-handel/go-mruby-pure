// Native (iOS/Android): the OS keychain / keystore.
//
// Metro resolves `index.web.ts` for web instead: `react-native-keychain`
// calls `TurboModuleRegistry.getEnforcing('RNKeychainManager')` at import
// time, which throws in a browser.
export {
    getAllGenericPasswordServices,
    getAllInternetCredentialServers,
    getGenericPassword,
    getInternetCredentials,
    resetGenericPassword,
    resetInternetCredentials,
    SECURITY_LEVEL,
    setGenericPassword,
    setInternetCredentials,
} from 'react-native-keychain';
