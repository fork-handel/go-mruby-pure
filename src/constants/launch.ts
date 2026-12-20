export type LaunchType = 'add-server' | 'add-server-deeplink' | 'normal' | 'deeplink' | 'notification';

const Launch = {
    AddServer: 'add-server',
    AddServerFromDeepLink: 'add-server-deeplink',
    Normal: 'normal',
    DeepLink: 'deeplink',
    Notification: 'notification',
} as const;

export default Launch;
