import type {User} from '@plaatfm/core/client/rest/types';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * ContextActions.vue, ported without ContextActionMenu (not present in this
 * repo) — a plain list of Pressable rows. Edit quota is dropped: quota
 * editing needs the spaces/drive store, which isn't ported here (see
 * sidebar/EditPanel.tsx's header comment). Show details / Edit / Delete cover
 * what's left of the primary + quaternary sections.
 */
export default function ContextActions({
    items,
    onShowDetails,
    onEdit,
    onDelete,
}: {
    items: User[];
    onShowDetails: (items: User[]) => void;
    onEdit: (items: User[]) => void;
    onDelete: (items: User[]) => void;
}) {
    const single = items.length === 1;

    return (
        <GtkBox>
            {single ? (
                <GtkButton
                    accessibilityRole='button'
                    className='flex-row items-center gap-2 px-3 py-2'
                    onPress={() => onEdit(items)}
                >
                    <GtkImage name='pencil' />
                    <GtkLabel className=''>Edit</GtkLabel>
                </GtkButton>
            ) : null}
            <GtkButton
                accessibilityRole='button'
                testID='Delete'
                accessibilityLabel='Delete'
                className='flex-row items-center gap-2 px-3 py-2'
                onPress={() => onDelete(items)}
            >
                <GtkImage name='trash-2' />
                <GtkLabel className=''>Delete</GtkLabel>
            </GtkButton>
            {single ? (
                <GtkButton
                    accessibilityRole='button'
                    className='flex-row items-center gap-2 px-3 py-2'
                    onPress={() => onShowDetails(items)}
                >
                    <GtkLabel>ℹ️</GtkLabel>
                    <GtkLabel className=''>Show details</GtkLabel>
                </GtkButton>
            ) : null}
        </GtkBox>
    );
}
