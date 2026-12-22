// Web stand-in for `@mattermost/react-native-emm`.
//
// A browser/GTK webview has no EMM TurboModule: no managed-config listener, no
// blur screen, no native biometric prompt. So the device always reports as
// secured and authentication always succeeds — the same posture as
// `session_attributes_manager/index.web.ts`: web gates are not enforceable
// here, so nothing is blocked. Types mirror the package's public surface.
import type {EnterpriseMobilityManager} from '@mattermost/react-native-emm';

export type AuthenticationOutcome = (typeof AuthenticationOutcome)[keyof typeof AuthenticationOutcome];

// Values mirrored from the package (types/authenticate): re-exporting them
// would load NativeEmm, whose TurboModuleRegistry.get('Emm') is undefined in a
// browser and crashes the bundle on load.
export const AuthenticationOutcome = {
    Failed: 'E_AUTH_FAILED',
    Cancelled: 'E_CANCELLED',
    Indeterminate: 'E_INDETERMINATE',
} as const;

export class AuthenticationError extends Error {
    readonly outcome: AuthenticationOutcome;

    constructor(outcome: AuthenticationOutcome, message?: string) {
        super(message ?? outcome);
        this.name = 'AuthenticationError';
        this.outcome = outcome;
    }
}
export type {AuthenticateConfig, AuthenticationMethods, ManagedConfigCallBack} from '@mattermost/react-native-emm';

const Emm: EnterpriseMobilityManager = {
    addListener: () => ({remove: () => undefined}),
    authenticate: async () => true,
    deviceSecureWith: async () => ({face: true, fingerprint: false, passcode: false}),
    enableBlurScreen: () => undefined,
    applyBlurEffect: () => undefined,
    removeBlurEffect: () => undefined,
    exitApp: () => undefined,
    getManagedConfig: <T>() => ({}) as T,
    isDeviceSecured: async () => true,
    openSecuritySettings: () => undefined,
    setAppGroupId: () => undefined,
};

export default Emm;
