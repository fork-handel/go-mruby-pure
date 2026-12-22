import {isEnabled, menuArgs} from '@/extensions/menuItem';
import {APP_FILES_UPLOAD_MENU} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import {canCreatePermissions} from '@/utils/resource_permissions';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkModelButton from '@plaatfm/ui/GtkModelButton';
import GtkPopoverMenu, {GtkPopoverSeparator} from '@plaatfm/ui/GtkPopoverMenu';
import type {Anchor} from '@plaatfm/ui/Popover';
import {type IconName} from '@plaatfm/ui/GtkImage';

/**
 * CreateOrUploadMenu.vue: the FAB's drop. The first group is whatever is
 * registered at `app.files.upload-menu` — new folder, one entry per creatable
 * file type, new shortcut (extensions/files.ts's registerUploadMenu, web's
 * useUploadActions.ts). Which file types appear therefore comes from the
 * apps' own `appInfo` claims, not from this file.
 *
 * The upload group below is built in, as it is in Vue: uploading is the
 * menu's own affordance rather than a contributed action.
 */
type Item = {id: string; icon: IconName; label: string; onPress: () => void; disabled?: boolean};

export default function CreateOrUploadMenu({
    onClose,
    anchor = null,
    section = 'files',
    context,
    onUploadFiles,
    onUploadFolder,
    onUploadMedia,
}: {
    onClose: () => void;
    anchor?: Anchor | null;
    /** "files" lists the creatable file types; "other" the folder, shortcut and uploads. */
    section?: 'files' | 'other';
    /** Absent until the route resolves a drive; the create group is empty then. */
    context?: MenuSelection;
    onUploadFiles?: () => void;
    onUploadFolder?: () => void;
    /** Native only — the camera roll. Absent on web, where the file input covers it. */
    onUploadMedia?: () => void;
}) {
    const {menuItem: createActions} = useExtensionPoint(APP_FILES_UPLOAD_MENU);
    const {request} = useExtensionBus();
    const applicable = context
        ? createActions
              .filter((item) => isEnabled(item, context))
              .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))
        : [];
    // An empty create group is indistinguishable from a working one with
    // nothing to offer, so it used to be the one failure that showed as a blank
    // menu and nothing else. Say which of the two it is.
    if (!context && createActions.length) {
        console.warn('[files] + New has no folder to create in: the route resolved no drive');
    }

    // `create-new-file-<ext>` is one creatable type; the folder and the shortcut
    // are their own actions, and belong with the uploads behind the arrow.
    const isFileType = (id: string) => id.includes('create-new-file-');
    const forSection = applicable.filter((action) =>
        section === 'files' ? isFileType(action.id) : !isFileType(action.id),
    );

    const toItem = (action: (typeof applicable)[number]): Item => ({
        id: action.id,
        icon: (action.icon ?? 'plus') as IconName,
        label: action.label,
        onPress: () => void request(action.action, menuArgs(action, context!)),
    });

    // Upstream's `v-if="canUpload"`: no createable folder, no upload entries.
    const canUpload = canCreatePermissions(context?.folderPermissions);

    const groups: Item[][] = [
        forSection.map(toItem),
        section === 'files' || !canUpload
            ? ([] as Item[])
            : ([
                  {
                      id: 'upload-files',
                      icon: 'upload',
                      label: 'Files Upload',
                      onPress: () => onUploadFiles?.(),
                      disabled: !onUploadFiles,
                  },
                  {
                      id: 'upload-folder',
                      icon: 'upload',
                      label: 'Folder Upload',
                      onPress: () => onUploadFolder?.(),
                      disabled: !onUploadFolder,
                  },
                  ...(onUploadMedia
                      ? [
                            {
                                id: 'upload-media',
                                icon: 'image',
                                label: 'Media Upload',
                                onPress: onUploadMedia,
                            } satisfies Item,
                        ]
                      : []),
              ] satisfies Item[]),
    ].filter((group) => group.length > 0);

    return (
        <GtkPopoverMenu anchor={anchor} onClose={onClose} align='start'>
            {groups.map((group, index) => (
                <GtkBox key={index}>
                    {index > 0 ? <GtkPopoverSeparator /> : null}
                    {group.map((item) => (
                        <GtkModelButton
                            key={item.id}
                            testID={item.label}
                            label={item.label}
                            icon={item.icon}
                            disabled={item.disabled}
                            onPress={() => {
                                onClose();
                                item.onPress();
                            }}
                        />
                    ))}
                </GtkBox>
            ))}
        </GtkPopoverMenu>
    );
}
