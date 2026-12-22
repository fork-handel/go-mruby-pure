import type {Group} from '@plaatfm/core/client/rest/types';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Groups/ContextActions.vue: the action menu for the current group selection
 * (useGroupActionsEdit / useGroupActionsDelete / useActionsShowDetails,
 * flattened into a static list — this app has no action-registry). Edit is
 * hidden for a single read-only group and for multi-select, same as web.
 */
export default function ContextActions({
    groups,
    onShowDetails,
    onEdit,
    onDelete,
}: {
    groups: Group[];
    onShowDetails: () => void;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const canEdit = groups.length === 1 && !groups[0]?.groupTypes?.includes('ReadOnly');
    const canDelete = groups.length > 0 && !groups.some((g) => g.groupTypes?.includes('ReadOnly'));

    return (
        <GtkBox>
            {canEdit ? (
                <GtkButton
                    accessibilityRole='button'
                    onPress={onEdit}
                    className='w-full flex-row items-center px-2 py-2'
                >
                    <GtkImage name='pencil' className='mr-2' />
                    <GtkLabel className=''>Edit</GtkLabel>
                </GtkButton>
            ) : null}
            {canDelete ? (
                <GtkButton
                    accessibilityRole='button'
                    accessibilityLabel={groups.length === 1 ? `Delete ${groups[0]?.displayName}` : 'Delete'}
                    testID={groups.length === 1 ? `Delete ${groups[0]?.displayName}` : undefined}
                    onPress={onDelete}
                    className='w-full flex-row items-center px-2 py-2'
                >
                    <GtkImage name='trash-2' className='mr-2' />
                    <GtkLabel className=''>Delete</GtkLabel>
                </GtkButton>
            ) : null}
            <GtkButton
                accessibilityRole='button'
                onPress={onShowDetails}
                className='w-full flex-row items-center px-2 py-2'
            >
                <GtkImage name='info' className='mr-2' />
                <GtkLabel className=''>Show details</GtkLabel>
            </GtkButton>
        </GtkBox>
    );
}
