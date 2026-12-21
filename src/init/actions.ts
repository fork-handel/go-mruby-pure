import {
    cast,
    copyLink,
    lockVault,
    navigate,
    navigateToTrash,
    showDetails,
    showMembers,
    showShares,
    unlockVault,
} from '@/commands/local/ui';
import {
    createDrive,
    createDriveFromResources,
    deleteDrive,
    disableDrive,
    duplicateDrive,
    restoreDrive,
    updateDrive,
} from '@/commands/remote/drive';
import {downloadArchive, downloadFile} from '@/commands/remote/download';
import {fetchFileContent, saveFileContent} from '@/commands/remote/file';
import {
    copyResource,
    copyResourceAcrossDrives,
    createFolder,
    deleteResource,
    deleteTrashedResource,
    emptyTrash,
    followDriveItem,
    moveResource,
    restoreResource,
    unfollowDriveItem,
} from '@/commands/remote/resource';
import {createLink, mountShare, setShareHidden, unmountShare} from '@/commands/remote/share';
import DatabaseManager from '@/database/manager';
import {trace} from '@/lib/traces';
import {handle} from '@plaatfm/extension-system/bus';

// biome-ignore lint/suspicious/noExplicitAny: a command takes whatever arguments it takes.
type Command = (serverUrl: string, ...args: any[]) => unknown;

/**
 * Answers `request(id, args)` on the bus by calling `command` with the active
 * server's url followed by `args`.
 */
function registerAction({id}: {id: string}, command: Command) {
    return handle(id, (args: unknown[] = []) =>
        trace(`action.${id}`, {}, async () => {
            const serverUrl = await DatabaseManager.getActiveServerUrl();
            if (!serverUrl) throw new Error('No active server');
            return command(serverUrl, ...args);
        }),
    );
}

registerAction({id: 'file.copy'}, copyResource);
registerAction({id: 'file.move'}, moveResource);
registerAction({id: 'file.rename'}, moveResource);
registerAction({id: 'file.delete'}, deleteResource);
registerAction({id: 'file.restore'}, restoreResource);
registerAction({id: 'file.undo-delete'}, restoreResource);
registerAction({id: 'file.favorite'}, followDriveItem);
registerAction({id: 'file.unfavorite'}, unfollowDriveItem);
registerAction({id: 'file.create-new-file'}, saveFileContent);
registerAction({id: 'file.create-new-shortcut'}, saveFileContent);
registerAction({id: 'file.create-new-folder'}, createFolder);
registerAction({id: 'file.create-link'}, createLink);
registerAction({id: 'file.open-shortcut'}, fetchFileContent);

registerAction({id: 'space.create'}, createDrive);
registerAction({id: 'space.rename'}, updateDrive);
registerAction({id: 'space.edit-description'}, updateDrive);
registerAction({id: 'space.edit-quota'}, updateDrive);
registerAction({id: 'space.set-icon'}, updateDrive);
registerAction({id: 'space.set-image'}, updateDrive);
registerAction({id: 'space.edit-readme'}, saveFileContent);
registerAction({id: 'space.upload-image'}, saveFileContent);
registerAction({id: 'space.delete-image'}, deleteResource);
registerAction({id: 'space.disable'}, disableDrive);
registerAction({id: 'space.restore'}, restoreDrive);
registerAction({id: 'space.delete'}, deleteDrive);

registerAction({id: 'trash.restore'}, restoreResource);
registerAction({id: 'trash.empty'}, emptyTrash);
registerAction({id: 'trash.empty-bin'}, emptyTrash);

registerAction({id: 'file.cast'}, cast);
registerAction({id: 'file.paste'}, copyResourceAcrossDrives);
registerAction({id: 'file.download'}, downloadFile);
registerAction({id: 'file.download-fallback'}, downloadFile);
registerAction({id: 'file.download-archive'}, downloadArchive);
registerAction({id: 'file.enable-sync'}, mountShare);
registerAction({id: 'file.disable-sync'}, unmountShare);
registerAction({id: 'file.toggle-hide-share'}, setShareHidden);
registerAction({id: 'file.create-space-from-resource'}, createDriveFromResources);
registerAction({id: 'file.navigate'}, navigate);
registerAction({id: 'file.show-details'}, showDetails);
registerAction({id: 'file.show-shares'}, showShares);
registerAction({id: 'file.copy-permanent-link'}, copyLink);

registerAction({id: 'space.duplicate'}, duplicateDrive);
registerAction({id: 'space.members'}, showMembers);

registerAction({id: 'trash.delete-permanently'}, deleteTrashedResource);
registerAction({id: 'trash.navigate'}, navigateToTrash);

registerAction({id: 'vault.lock'}, lockVault);
registerAction({id: 'vault.unlock'}, unlockVault);
