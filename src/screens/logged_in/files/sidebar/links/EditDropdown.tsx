import Drop from '@plaatfm/ui/Drop';
import ContextMenuItem from '@/screens/logged_in/files/sidebar/links/ContextMenuItem';
import ExpirationDatepicker from '@/screens/logged_in/files/sidebar/collaborators/invite/ExpirationDatepicker';
import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * web-app-files/src/components/SideBar/Shares/Links/EditDropdown.vue: the
 * "⋮" menu on a link row — set/remove expiration date, set password, delete.
 * Rename and the link's type both PATCH the permission's `link` object.
 * "Remove password" is unavailable — setLinkPassword only sets one, there is
 * no clear endpoint.
 *
 * Rename and password open their own dialog routes (link-rename /
 * link-password), which PATCH the permission by id; this dropdown only
 * supplies the ids.
 */
export default function EditDropdown({
    hasPassword,
    expirationDateTime,
    isModifiable,
    name,
    driveId,
    itemId,
    permissionId,
    onExpirationChange,
    onDelete,
}: {
    hasPassword: boolean;
    expirationDateTime?: string | null;
    isModifiable: boolean;
    /** The link's current display name, which Rename starts from. */
    name?: string;
    driveId: string;
    itemId?: string;
    permissionId: string;
    onExpirationChange: (expirationDateTime: string | null) => void;
    onDelete: () => void;
}) {
    if (!isModifiable) return null;

    return (
        <Drop
            label='Edit public link'
            toggle={
                <GtkLabel accessibilityLabel='More options' className='px-1'>
                    ⋮
                </GtkLabel>
            }
        >
            {(close) => (
                <GtkBox>
                    <ExpirationDatepicker
                        currentExpirationDate={expirationDateTime}
                        onChange={(date) => {
                            onExpirationChange(date);
                            close();
                        }}
                    />

                    <ContextMenuItem
                        option={{
                            title: 'Rename',
                            icon: 'pencil',
                            onPress: () => {
                                close();
                                navigateToScreen(Screens.LINK_RENAME, {
                                    driveId,
                                    itemId,
                                    permissionId,
                                    initialName: name ?? '',
                                });
                            },
                        }}
                    />

                    <ContextMenuItem
                        option={{
                            title: hasPassword ? 'Edit password' : 'Add password',
                            icon: 'lock',
                            onPress: () => {
                                close();
                                navigateToScreen(Screens.LINK_PASSWORD, {driveId, itemId, permissionId, hasPassword});
                            },
                        }}
                    />

                    <GtkBox className='mt-2 border-t pt-2'>
                        <ContextMenuItem
                            option={{
                                title: 'Delete link',
                                icon: 'trash-2',
                                destructive: true,
                                onPress: () => {
                                    onDelete();
                                    close();
                                },
                            }}
                        />
                    </GtkBox>
                </GtkBox>
            )}
        </Drop>
    );
}
