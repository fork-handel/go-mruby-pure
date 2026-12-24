import {View} from 'react-native';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkCheckButton from '@plaatfm/ui/GtkCheckButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import {dueOf} from '@/utils/tasks/views';

import type {Task} from '@/client/tasks/types';

/** Sub-tasks section (Planify Widgets/SubItems): completed count, rows with due dates, load-more and add affordances. */
export function SubItems({
    subtasks,
    showCompleted = true,
    hasMore = false,
    onToggle,
    onAdd,
    onLoadMore,
}: {
    subtasks: Task[];
    showCompleted?: boolean;
    hasMore?: boolean;
    onToggle?: (task: Task) => void;
    onAdd?: () => void;
    onLoadMore?: () => void;
}) {
    const done = subtasks.filter((t) => t.done).length;
    const visible = showCompleted ? subtasks : subtasks.filter((t) => !t.done);
    return (
        <AdwPreferencesGroup title={`Sub-tasks (${done}/${subtasks.length})`}>
            {visible.map((task) => {
                const due = dueOf(task);
                return (
                    <AdwActionRow
                        key={task.id}
                        title={<GtkLabel dimmed={!!task.done}>{task.title ?? ''}</GtkLabel>}
                        subtitle={due ? due.slice(0, 10) : undefined}
                        prefix={
                            <GtkCheckButton
                                checked={!!task.done}
                                label={`Complete ${task.title ?? ''}`}
                                onPress={() => onToggle?.(task)}
                            />
                        }
                    />
                );
            })}
            <View className='flex-row gap-2 p-2'>
                {hasMore ? (
                    <GtkButton variant='flat' onPress={onLoadMore}>
                        <GtkLabel>Load more</GtkLabel>
                    </GtkButton>
                ) : null}
                {onAdd ? (
                    <GtkButton variant='flat' accessibilityLabel='Add sub-task' onPress={onAdd}>
                        <GtkImage name='plus' size={16} />
                        <GtkLabel>Add sub-task</GtkLabel>
                    </GtkButton>
                ) : null}
            </View>
        </AdwPreferencesGroup>
    );
}
