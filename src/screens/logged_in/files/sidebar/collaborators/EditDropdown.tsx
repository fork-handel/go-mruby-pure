import Drop from '@plaatfm/ui/Drop';
import ContextMenuItem from '@/components/logged_in/files/sidebar/collaborators/ContextMenuItem';
import ExpirationDatepicker from '@/components/logged_in/files/sidebar/collaborators/invite/ExpirationDatepicker';
import ContextualHelper from '@/components/ContextualHelper';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * web-app-files/src/components/SideBar/Shares/Collaborators/EditDropdown.vue:
 * the "⋮" menu on a collaborator row — set/remove the expiration date, remove
 * the share, and the read-only "Access details". Dropped versus web:
 * "Navigate to parent" for indirect shares, which needs indirect/ancestor
 * info this app's Permission type does not carry.
 */
export default function EditDropdown({
    expirationDateTime,
    canEdit,
    canRemove,
    removeLabel,
    accessDetails,
    onExpirationChange,
    onRemove,
}: {
    expirationDateTime?: string | null;
    canEdit: boolean;
    canRemove: boolean;
    /** EditDropdown.vue's `accessDetails`: name, type, expiry, shared on, invited by. */
    accessDetails?: string[];
    /** "Remove share" for a file/folder collaborator, "Remove member" for a space member. */
    removeLabel: string;
    onExpirationChange: (expirationDateTime: string | null) => void;
    onRemove: () => void;
}) {
    if (!canEdit && !canRemove && !accessDetails?.length) return null;

    return (
        <Drop label='Edit share' toggle={<ContextMenuIcon />}>
            {(close) => (
                <GtkBox>
                    {accessDetails?.length ? <ContextualHelper title='Access details' text={accessDetails} /> : null}
                    {canEdit ? (
                        <ExpirationDatepicker
                            currentExpirationDate={expirationDateTime}
                            onChange={(date) => {
                                onExpirationChange(date);
                                close();
                            }}
                        />
                    ) : null}
                    {canRemove ? (
                        <GtkBox className='mt-2 border-t pt-2'>
                            <ContextMenuItem
                                option={{
                                    title: removeLabel,
                                    icon: 'trash-2',
                                    destructive: true,
                                    onPress: () => {
                                        onRemove();
                                        close();
                                    },
                                }}
                            />
                        </GtkBox>
                    ) : null}
                </GtkBox>
            )}
        </Drop>
    );
}

function ContextMenuIcon() {
    return (
        <GtkBox accessibilityLabel='Open context menu with share editing options' className='px-1'>
            <GtkLabel className=''>⋮</GtkLabel>
        </GtkBox>
    );
}
