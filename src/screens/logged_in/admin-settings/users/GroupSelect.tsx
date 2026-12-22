import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';
import type {Group} from '@plaatfm/core/client/rest/types';
import GtkCheckButton from '@plaatfm/ui/GtkCheckButton';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * GroupSelect.vue, ported without oc-select — a checkbox list in a
 * GtkScrolledWindow (groupOptions is always a short admin-facing list, never long
 * enough to need FlashList).
 */
export default function GroupSelect({
    selectedGroups,
    groupOptions,
    onSelectedOptionChange,
}: {
    selectedGroups: Group[];
    groupOptions: Group[];
    onSelectedOptionChange: (groups: Group[]) => void;
}) {
    function toggle(group: Group) {
        const isSelected = selectedGroups.some((g) => g.id === group.id);
        onSelectedOptionChange(
            isSelected ? selectedGroups.filter((g) => g.id !== group.id) : [...selectedGroups, group],
        );
    }

    return (
        <GtkBox>
            <GtkLabel className='mb-1'>Groups</GtkLabel>
            <GtkScrolledWindow className='max-h-64 border'>
                {groupOptions.map((group) => {
                    const readonly = group.groupTypes?.includes('ReadOnly');
                    const checked = selectedGroups.some((g) => g.id === group.id);
                    return (
                        <GtkBox
                            key={group.id ?? group.displayName}
                            className='flex-row items-center gap-2 border-b px-3 py-2'
                        >
                            <GtkCheckButton
                                testID={`Select group ${group.displayName ?? ''}`}
                                checked={checked}
                                disabled={readonly}
                                label={`Select group ${group.displayName ?? ''}`}
                                onPress={() => toggle(group)}
                            />
                            <AdwAvatar name={group.displayName ?? ''} size={16} />
                            <GtkLabel className=''>{group.displayName}</GtkLabel>
                        </GtkBox>
                    );
                })}
                {groupOptions.length === 0 ? (
                    <AdwStatusPage icon='users' compact title='No groups available.' className='py-3' />
                ) : null}
            </GtkScrolledWindow>
        </GtkBox>
    );
}
