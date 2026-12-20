// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Global types the copied mattermost-mobile security layer reads/writes.
// OpenCloud serves no Mattermost client config, so `ClientConfig` stays an
// open string record and every flag simply reads as absent.
interface ClientConfig {
    [key: string]: string | undefined;
    SiteName?: string;
    MobileEnableBiometrics?: string;
    MobileJailbreakProtection?: string;
    MobilePreventScreenCapture?: string;
}

type SecurityClientConfig = Pick<
    ClientConfig,
    'MobileEnableBiometrics' | 'MobileJailbreakProtection' | 'MobilePreventScreenCapture' | 'SiteName'
>;

interface ActiveServerOptions {
    skipJailbreakCheck?: boolean;
    skipBiometricCheck?: boolean;
    forceSwitch?: boolean;
}

type ManagedConfig = {
    allowOtherServers?: string;
    blurApplicationScreen?: string;
    copyAndPasteProtection?: string;
    inAppPinCode?: string;
    inAppSessionAuth?: string;
    jailbreakProtection?: string;
    serverName?: string;
    serverUrl?: string;
    timeout?: string;
    timeoutVPN?: string;
    username?: string;
    useVPN?: string;
    vendor?: string;
};
