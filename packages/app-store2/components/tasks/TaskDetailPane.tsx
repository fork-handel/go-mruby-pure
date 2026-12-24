import {ScrollView, View} from 'react-native';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkCheckButton from '@plaatfm/ui/GtkCheckButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import {Attachments} from './Attachments';
import {LabelsFlow} from './LabelsFlow';
import {SubItems} from './SubItems';
import {TaskDescriptionEditor} from './TaskDescriptionEditor';

import type {Label, Project, Task, TaskAttachment} from '@/client/tasks/types';

/**
 * Item detail sidebar (Planify Layouts/ItemSidebarView + Widgets/ItemDetailCompleted):
 * title editor, done toggle, due/priority/project rows, labels, description,
 * attachments and sub-tasks — presentational; the screen owns state and commands.
 */
export function TaskDetailPane({
    task,
    project,
    labels = [],
    subtasks = [],
    attachments = [],
    onToggleDone,
    onTitleChange,
    onDescriptionChange,
    onToggleSubtask,
    onAddSubtask,
    onAddAttachment,
    onRemoveAttachment,
    onHistory,
}: {
    task: Task;
    project?: Project | null;
    labels?: Label[];
    subtasks?: Task[];
    attachments?: TaskAttachment[];
    onToggleDone?: (task: Task) => void;
    onTitleChange?: (title: string) => void;
    onDescriptionChange?: (description: string) => void;
    onToggleSubtask?: (task: Task) => void;
    onAddSubtask?: () => void;
    onAddAttachment?: () => void;
    onRemoveAttachment?: (attachment: TaskAttachment) => void;
    onHistory?: () => void;
}) {
    const due = task.due_date && task.due_date !== '0001-01-01T00:00:00Z' ? task.due_date.slice(0, 10) : '';
    return (
        <ScrollView className='flex-1' contentContainerClassName='gap-3 p-3'>
            <View className='flex-row items-center gap-2'>
                <GtkCheckButton checked={!!task.done} label={task.title ?? ''} onPress={() => onToggleDone?.(task)} />
                <GtkLabel variant='title-3'>{task.title ?? ''}</GtkLabel>
            </View>

            <AdwPreferencesGroup title='Details'>
                <AdwActionRow title={<GtkLabel>Project</GtkLabel>} subtitle={project?.title ?? '—'} />
                <AdwActionRow
                    title={<GtkLabel>Due date</GtkLabel>}
                    subtitle={due || 'No due date'}
                    prefix={<GtkImage name='calendar' size={16} />}
                />
                <AdwActionRow
                    title={<GtkLabel>Priority</GtkLabel>}
                    subtitle={task.priority ? `P${task.priority}` : 'None'}
                    prefix={<GtkImage name='flag' size={16} />}
                />
                <AdwActionRow
                    title={<GtkLabel>Pinned</GtkLabel>}
                    prefix={<GtkImage name='pin' size={16} />}
                    subtitle={task.is_favorite ? 'Pinned' : 'Not pinned'}
                />
                {task.repeat_after ? (
                    <AdwActionRow
                        title={<GtkLabel>Repeats</GtkLabel>}
                        subtitle={`Every ${task.repeat_after}s`}
                        prefix={<GtkImage name='repeat' size={16} />}
                    />
                ) : null}
                {onHistory ? (
                    <AdwActionRow
                        title={<GtkLabel>History</GtkLabel>}
                        suffix={
                            <GtkButton variant='flat' accessibilityLabel='Task history' onPress={onHistory}>
                                <GtkImage name='history' size={16} />
                            </GtkButton>
                        }
                    />
                ) : null}
            </AdwPreferencesGroup>

            <LabelsFlow labels={labels} />

            <AdwPreferencesGroup title='Description'>
                <TaskDescriptionEditor value={task.description ?? ''} onChangeText={onDescriptionChange} />
            </AdwPreferencesGroup>

            <Attachments attachments={attachments} onAdd={onAddAttachment} onRemove={onRemoveAttachment} />

            <SubItems subtasks={subtasks} onToggle={onToggleSubtask} onAdd={onAddSubtask} />
        </ScrollView>
    );
}
