import {useState} from 'react';
import AdwSplitButton from '@plaatfm/ui/AdwSplitButton';
import GtkBox from '@plaatfm/ui/GtkBox';
import FilesCreateOrUploadMenu from '@/screens/logged_in/files/FilesCreateOrUploadMenu';
import {useAnchor} from '@plaatfm/ui/Popover';
import {useAppBar} from '@/hooks/app_bar';
import {canCreatePermissions} from '@/utils/resource_permissions';

/**
 * The files app's "New" split button, filling `APP_RUNTIME_PRIMARY_ACTION`.
 * The header bar only renders the slot -- the button and its menu belong to
 * the app, so the shell no longer describes what a primary action looks like.
 */
export default function FilesNewButton() {
    const menu = useAnchor();
    const [section, setSection] = useState<'files' | 'other'>('files');
    // A folder the account cannot write to (a space shared viewer-only)
    // offers no creation at all — upstream's `currentFolder.canCreate()`
    // gate on the whole create affordance. Unknown letters (no folder
    // resolved yet) keep the button, as before.
    const {folderPermissions} = useAppBar();
    if (!canCreatePermissions(folderPermissions)) return null;

    return (
        <GtkBox ref={menu.ref} collapsable={false}>
            <AdwSplitButton
                label='New'
                icon='plus'
                testID='New'
                arrowTestID='New options'
                onPress={() => {
                    setSection('files');
                    menu.open();
                }}
                onPressArrow={() => {
                    setSection('other');
                    menu.open();
                }}
            />
            {menu.anchor ? (
                <FilesCreateOrUploadMenu anchor={menu.anchor} section={section} onClose={menu.close} />
            ) : null}
        </GtkBox>
    );
}
