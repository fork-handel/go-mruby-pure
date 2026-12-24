import {useEffect, useState} from 'react';
import {Pressable, View} from 'react-native';
import Animated, {interpolate, useAnimatedStyle, useSharedValue, withTiming} from 'react-native-reanimated';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import AnimatedCheckbox from './AnimatedCheckbox';
import {Attachments} from './Attachments';
import {LabelsSummary} from './LabelsSummary';
import {SubItems} from './SubItems';
import {TaskDescriptionEditor} from './TaskDescriptionEditor';

import type {Node} from '@/utils/tasks/tree';
import {dueOf} from '@/utils/tasks/views';
import type {Task} from '@/client/tasks/api';

const PRIORITY = {
    1: 'Low',
    2: 'Medium',
    3: 'High',
    4: 'Urgent',
    5: 'DO NOW',
} as const;
const PRIORITY_COLORS: Record<number, string> = {
    1: '#3584e4',
    2: '#33d17a',
    3: '#f5c211',
    4: '#ff7800',
    5: '#ed333b',
};

/** "Today", "Tomorrow" or a short date, the way Planify's due box reads. */
function dueLabel(value: string) {
    const due = new Date(value);
    const now = new Date();
    const days = Math.round(
        (Date.UTC(due.getFullYear(), due.getMonth(), due.getDate()) -
            Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) /
            86_400_000,
    );
    if (days === 0) return {text: 'Today', overdue: false};
    if (days === 1) return {text: 'Tomorrow', overdue: false};
    if (days === -1) return {text: 'Yesterday', overdue: true};
    return {
        text: due.toLocaleDateString(undefined, {day: 'numeric', month: 'short'}),
        overdue: days < 0,
    };
}

// Vikunja stores the description as HTML; the editor shows its plain text.
const plain = (html: string) =>
    html
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

export type TaskRowActions = {
    onToggle?: (task: Task) => void;
    onPin?: (task: Task) => void;
    onSelect?: (task: Task) => void;
    onPriority?: (task: Task) => void;
    onSchedule?: (task: Task) => void;
    onLabels?: (task: Task) => void;
    onReminder?: (task: Task) => void;
    onDeadline?: (task: Task) => void;
    onAttach?: (task: Task) => void;
    onAddSubtask?: (task: Task) => void;
    onToggleSubtask?: (task: Task) => void;
    onDescriptionChange?: (task: Task, description: string) => void;
    onHistory?: (task: Task) => void;
};

interface TaskRowProps {
    task: Node;
    open: boolean;
    projectName?: string;
    onOpen: () => void;
    expanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
    actions?: TaskRowActions;
    /** Back-compat shorthands, folded into `actions`. */
    onToggle?: () => void;
    onPin?: () => void;
    onSelect?: () => void;
}

/**
 * One task row (Planify Layouts/ItemRow): checkbox, editable content, due/deadline
 * box, priority/schedule/label/pin/reminder/attach buttons, labels summary,
 * attachments count, subtask toggle — expanding reveals the description
 * editor, attachments and sub-tasks inline. Presentational: every action is a callback.
 */
export function TaskRow({
    task,
    open,
    projectName,
    onOpen,
    expanded: controlledExpanded,
    onExpandedChange,
    actions,
    onToggle,
    onPin,
    onSelect,
}: TaskRowProps) {
    const [localExpanded, setLocalExpanded] = useState(false);
    const expanded = controlledExpanded ?? localExpanded;
    const setExpanded = (value: boolean) => {
        if (controlledExpanded === undefined) setLocalExpanded(value);
        onExpandedChange?.(value);
    };
    const dueAt = dueOf(task);
    const due = dueAt ? dueLabel(dueAt) : null;
    const priority = PRIORITY[(task.priority ?? 0) as keyof typeof PRIORITY];
    const priorityColor = PRIORITY_COLORS[task.priority ?? 0];
    const children = task.subtasks;
    const attachments = task.attachments ?? [];

    const act = (fn?: (task: Task) => void) => () => fn?.(task);

    return (
        <View className='px-3 py-2'>
            {/* main line */}
            <View className='flex-row items-center gap-2'>
                <Pressable
                    accessibilityRole='checkbox'
                    accessibilityState={{checked: !!task.done}}
                    accessibilityLabel={`${task.done ? 'Reopen' : 'Complete'} ${task.title ?? ''}`}
                    onPress={() => (actions?.onToggle ? actions.onToggle(task) : onToggle?.())}
                    hitSlop={8}
                    style={{width: 26, height: 26}}
                >
                    <AnimatedCheckbox
                        checked={!!task.done}
                        highlightColor='#78aeed'
                        checkmarkColor='#ffffff'
                        boxOutlineColor='rgba(255,255,255,0.4)'
                    />
                </Pressable>

                <Pressable
                    className='flex-1'
                    onPress={() => (actions?.onSelect ? actions.onSelect(task) : onSelect?.())}
                >
                    <DoneTitle title={task.title ?? ''} done={!!task.done} />
                </Pressable>

                {due ? (
                    <Pressable
                        accessibilityLabel={`Due ${due.text}`}
                        onPress={act(actions?.onSchedule)}
                        className='flex-row items-center gap-1 rounded-md px-2 py-0.5'
                        style={due.overdue ? {backgroundColor: 'rgba(237,51,59,0.22)'} : undefined}
                    >
                        <GtkImage name='calendar' size={14} />
                        <GtkLabel color={due.overdue ? 'error' : undefined} dimmed={!due.overdue}>
                            {due.text}
                        </GtkLabel>
                    </Pressable>
                ) : null}

                {priority ? (
                    <GtkButton
                        variant='flat'
                        accessibilityLabel={`Priority ${priority}`}
                        onPress={act(actions?.onPriority)}
                    >
                        <View
                            style={{
                                width: 10,
                                height: 10,
                                borderRadius: 5,
                                backgroundColor: priorityColor,
                            }}
                        />
                        <GtkImage name='flag' size={16} />
                    </GtkButton>
                ) : (
                    <GtkButton variant='flat' accessibilityLabel='Set priority' onPress={act(actions?.onPriority)}>
                        <GtkImage name='flag' size={16} />
                    </GtkButton>
                )}

                <GtkButton
                    variant='flat'
                    accessibilityLabel={`${task.is_favorite ? 'Unpin' : 'Pin'} ${task.title ?? ''}`}
                    onPress={() => (actions?.onPin ? actions.onPin(task) : onPin?.())}
                >
                    <GtkImage name='pin' size={16} className={task.is_favorite ? 'text-accent-color' : undefined} />
                </GtkButton>

                <GtkButton
                    variant='flat'
                    accessibilityLabel={expanded ? 'Collapse task details' : 'Expand task details'}
                    onPress={() => setExpanded(!expanded)}
                >
                    <GtkImage name={expanded ? 'chevron-down' : 'chevron-right'} size={16} />
                </GtkButton>
            </View>

            {/* meta line: project, labels, subtasks, attachments, reminders */}
            <View className='mt-1 flex-row flex-wrap items-center gap-2 pl-9'>
                {projectName ? <GtkLabel dimmed>{projectName}</GtkLabel> : null}
                <LabelsSummary labels={task.labels ?? []} />
                {children.length ? (
                    <GtkButton
                        variant='flat'
                        accessibilityLabel={open ? 'Collapse subtasks' : 'Expand subtasks'}
                        onPress={onOpen}
                    >
                        <GtkImage name={open ? 'chevron-down' : 'chevron-right'} size={14} />
                        <GtkLabel dimmed>
                            {`${children.filter((c) => c.done).length}/${children.length} subtasks`}
                        </GtkLabel>
                    </GtkButton>
                ) : null}
                {attachments.length ? (
                    <View className='flex-row items-center gap-1'>
                        <GtkImage name='paperclip' size={14} />
                        <GtkLabel dimmed>{attachments.length}</GtkLabel>
                    </View>
                ) : null}
                {task.reminders?.length ? (
                    <View className='flex-row items-center gap-1'>
                        <GtkImage name='bell' size={14} />
                        <GtkLabel dimmed>{task.reminders.length}</GtkLabel>
                    </View>
                ) : null}
            </View>

            {/* expanded detail (Planify ItemRow detail revealer) */}
            {expanded ? (
                <View className='mt-2 gap-2 pl-9'>
                    <TaskDescriptionEditor
                        value={plain(task.description ?? '')}
                        onChangeText={
                            actions?.onDescriptionChange
                                ? (text) => actions.onDescriptionChange!(task, text)
                                : undefined
                        }
                    />
                    <Attachments
                        attachments={attachments}
                        onAdd={actions?.onAttach ? () => actions.onAttach!(task) : undefined}
                    />
                    {children.length ? (
                        <SubItems
                            subtasks={children}
                            onToggle={actions?.onToggleSubtask}
                            onAdd={actions?.onAddSubtask ? () => actions.onAddSubtask!(task) : undefined}
                        />
                    ) : null}

                    {/* action buttons row */}
                    <View className='flex-row flex-wrap items-center gap-1'>
                        <GtkButton variant='flat' accessibilityLabel='Schedule' onPress={act(actions?.onSchedule)}>
                            <GtkImage name='calendar' size={16} />
                            <GtkLabel>Schedule</GtkLabel>
                        </GtkButton>
                        <GtkButton variant='flat' accessibilityLabel='Labels' onPress={act(actions?.onLabels)}>
                            <GtkImage name='tag' size={16} />
                            <GtkLabel>Labels</GtkLabel>
                        </GtkButton>
                        <GtkButton variant='flat' accessibilityLabel='Reminder' onPress={act(actions?.onReminder)}>
                            <GtkImage name='bell' size={16} />
                            <GtkLabel>Reminder</GtkLabel>
                        </GtkButton>
                        <GtkButton variant='flat' accessibilityLabel='Deadline' onPress={act(actions?.onDeadline)}>
                            <GtkImage name='alarm-clock' size={16} />
                            <GtkLabel>Deadline</GtkLabel>
                        </GtkButton>
                        <GtkButton variant='flat' accessibilityLabel='Attach file' onPress={act(actions?.onAttach)}>
                            <GtkImage name='paperclip' size={16} />
                            <GtkLabel>Attach</GtkLabel>
                        </GtkButton>
                        <GtkButton
                            variant='flat'
                            accessibilityLabel='Add sub-task'
                            onPress={act(actions?.onAddSubtask)}
                        >
                            <GtkImage name='plus' size={16} />
                            <GtkLabel>Sub-task</GtkLabel>
                        </GtkButton>
                        {actions?.onHistory ? (
                            <GtkButton variant='flat' accessibilityLabel='History' onPress={act(actions.onHistory)}>
                                <GtkImage name='history' size={16} />
                                <GtkLabel>History</GtkLabel>
                            </GtkButton>
                        ) : null}
                    </View>
                </View>
            ) : null}
        </View>
    );
}

/** The title of a task: when it is completed a line is drawn through it, left to right, and it fades. */
function DoneTitle({title, done}: {title: string; done: boolean}) {
    const progress = useSharedValue(done ? 1 : 0);
    useEffect(() => {
        progress.value = withTiming(done ? 1 : 0, {duration: done ? 280 : 140});
    }, [done, progress]);

    const text = useAnimatedStyle(() => ({
        opacity: interpolate(progress.value, [0, 1], [1, 0.5]),
    }));
    const line = useAnimatedStyle(() => ({width: `${progress.value * 100}%`}));

    return (
        <Animated.View style={[{alignSelf: 'flex-start', justifyContent: 'center'}, text]}>
            <GtkLabel>{title}</GtkLabel>
            <Animated.View
                pointerEvents='none'
                style={[
                    {
                        position: 'absolute',
                        left: 0,
                        height: 1.5,
                        borderRadius: 1,
                        backgroundColor: 'currentColor',
                    },
                    line,
                ]}
            />
        </Animated.View>
    );
}
