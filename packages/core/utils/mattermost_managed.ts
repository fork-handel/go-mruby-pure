import {APP_GROUP} from '@plaatfm/core/constants';

export function getIOSAppGroupDetails(): {
    appGroupIdentifier: string;
    appGroupSharedDirectory: string;
    appGroupDatabase: string;
} {
    // No @mattermost/rnutils native module in this app: the identifier is the
    // app's own group (app.json `com.apple.security.application-groups`); the
    // shared-directory/database paths stay empty, as before.
    return {appGroupIdentifier: APP_GROUP, appGroupSharedDirectory: '', appGroupDatabase: ''};
}
export async function deleteIOSDatabase(_args: any): Promise<void> {}
export function renameIOSDatabase(_from: string, _to: string): void {}
