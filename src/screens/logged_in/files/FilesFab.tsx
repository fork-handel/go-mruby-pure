import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import FilesCreateOrUploadMenu from '@/screens/logged_in/files/FilesCreateOrUploadMenu';
import {useAnchor} from '@plaatfm/ui/Popover';
import {useAppBar} from '@/hooks/app_bar';
import {canCreatePermissions} from '@/utils/resource_permissions';

/**
 * The same action in its floating position, filling
 * `APP_RUNTIME_FLOATING_ACTION`. AppFloatingActionButton decides *whether*
 * the slot shows (the breakpoint); this decides what it looks like.
 */
export default function FilesFab() {
    const menu = useAnchor();
    // The floating twin of FilesNewButton: no creation affordance in a
    // folder the account cannot write to.
    const {folderPermissions} = useAppBar();
    if (!canCreatePermissions(folderPermissions)) return null;

    return (
        <GtkBox ref={menu.ref} collapsable={false}>
            <GtkButton
                accessibilityRole='button'
                accessibilityLabel='New'
                onPress={menu.open}
                className='absolute bottom-5 right-5 size-14 items-center justify-center'
            >
                <GtkImage name='plus' size={26} className='' />
            </GtkButton>
            {menu.anchor ? <FilesCreateOrUploadMenu anchor={menu.anchor} onClose={menu.close} /> : null}
        </GtkBox>
    );
}
