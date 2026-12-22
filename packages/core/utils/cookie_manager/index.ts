// Native (iOS/Android): the platform cookie store.
//
// Metro resolves `index.web.ts` for web instead: the package calls
// `TurboModuleRegistry.getEnforcing('CookieManager')` at import time, which
// throws in a browser.
export {default, type Cookie, type Cookies} from '@preeternal/react-native-cookie-manager';
