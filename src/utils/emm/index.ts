// Native (iOS/Android): the real EMM TurboModule-backed package.
//
// Metro resolves `index.web.ts` for web instead: the package registers the
// `Emm` TurboModule at import time, which does not exist in a browser.
export {default} from '@mattermost/react-native-emm';
export * from '@mattermost/react-native-emm';
