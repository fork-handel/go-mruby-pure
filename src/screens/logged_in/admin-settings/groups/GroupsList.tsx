import type {Group} from '@plaatfm/core/client/rest/types';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkColumnView, {type GtkColumn} from '@plaatfm/ui/GtkColumnView';
import GtkColumnViewRow from '@plaatfm/ui/GtkColumnViewRow';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';

const COLUMNS: GtkColumn[] = [
    {key: 'name', label: 'Group name', className: 'min-w-0 flex-1'},
    {key: 'members', label: 'Members', className: 'hidden w-24 justify-end sm:flex'},
];

/**
 * Groups/GroupsList.vue on the files app's table -- GtkColumnView and
 * GtkColumnViewRow. Sorting, keyboard navigation and pagination are web-only
 * conveniences (oc-table + usePagination) the file list does without too.
 */
export default function GroupsList({
    groups,
    selectedIds,
    isLoading = false,
    onToggleSelect,
    onToggleAll,
    onShowDetails,
    onShowEdit,
    onOpenActions,
}: {
    groups: Group[];
    selectedIds: string[];
    isLoading?: boolean;
    onToggleSelect: (group: Group) => void;
    onToggleAll: () => void;
    onShowDetails: (group: Group) => void;
    onShowEdit: (group: Group) => void;
    onOpenActions: (group: Group) => void;
}) {
    if (isLoading) {
        return (
            <GtkBox className={cn('flex-1 items-center justify-center p-8')}>
                <AdwSpinner />
            </GtkBox>
        );
    }

    return (
        <GtkColumnView
            columns={COLUMNS}
            data={groups}
            keyExtractor={(item) => item.id ?? ''}
            selectable
            allSelected={groups.length > 0 && selectedIds.length === groups.length}
            someSelected={selectedIds.length > 0}
            onToggleAll={onToggleAll}
            empty='No groups found.'
            renderRow={(item) => {
                const readOnly = item.groupTypes?.includes('ReadOnly') ?? false;

                return (
                    <GtkColumnViewRow
                        selected={selectedIds.includes(item.id ?? '')}
                        selectable
                        selectLabel={`Select ${item.displayName ?? ''}`}
                        onPress={() => onShowDetails(item)}
                        onLongPress={() => onOpenActions(item)}
                        onToggleSelect={() => onToggleSelect(item)}
                    >
                        <GtkBox className={cn('min-w-0 flex-1 flex-row items-center gap-2')}>
                            <AdwAvatar name={item.displayName ?? ''} size={32} />
                            <GtkLabel testID={item.displayName} numberOfLines={1} className={cn('min-w-0 flex-1')}>
                                {item.displayName}
                            </GtkLabel>
                            {readOnly ? (
                                <GtkImage
                                    name='lock'
                                    size={14}
                                    accessibilityLabel="This group is read-only and can't be edited"
                                    className={cn('')}
                                />
                            ) : null}
                        </GtkBox>

                        <GtkLabel className={cn('hidden w-24 text-right sm:flex')}>
                            {item.members?.length ?? 0}
                        </GtkLabel>

                        <GtkBox className={cn('w-16 flex-row justify-end gap-1')}>
                            {readOnly ? null : (
                                <GtkButton
                                    testID='Edit'
                                    accessibilityRole='button'
                                    accessibilityLabel='Edit'
                                    onPress={() => onShowEdit(item)}
                                    className={cn('p-1')}
                                >
                                    <GtkImage name='pencil' size={15} className={cn('')} />
                                </GtkButton>
                            )}
                            <GtkButton
                                accessibilityRole='button'
                                accessibilityLabel={`More actions ${item.displayName}`}
                                testID={`More actions ${item.displayName}`}
                                onPress={() => onOpenActions(item)}
                                className={cn('p-1')}
                            >
                                <GtkImage name='ellipsis' size={15} className={cn('')} />
                            </GtkButton>
                        </GtkBox>
                    </GtkColumnViewRow>
                );
            }}
        />
    );
}
