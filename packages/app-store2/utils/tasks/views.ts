import type {IconName} from '@plaatfm/ui/GtkImage';

import type {Task} from '@/client/tasks/api';

// Vikunja spells an unset date as Go's zero time.
const UNSET = '0001-01-01T00:00:00Z';
export const dueOf = (task: Task) => (task.due_date && task.due_date !== UNSET ? task.due_date : null);

export type View = {
    id: string;
    label: string;
    icon: IconName;
    /** Sidebar dot colour, as in Planify's filter definitions (core/Objects/Filters). */
    color: string;
    /** Whether a locally stored task belongs in this view (the fetch side is commands/remote/task.fetchTasksForView). */
    includes: (task: Task, today: string) => boolean;
};

const due = (task: Task) => dueOf(task);

// The sidebar's entries are app chrome, not records: fixed filters over the task set, as Planify has them.
export const VIEWS: readonly View[] = [
    {
        id: 'inbox',
        color: '#3584e4',
        label: 'Inbox',
        icon: 'inbox',
        includes: (t) => !t.done,
    },
    {
        id: 'today',
        color: '#33d17a',
        label: 'Today',
        icon: 'sun',
        includes: (t, today) => !t.done && !!due(t) && due(t)!.slice(0, 10) <= today,
    },
    {
        id: 'scheduled',
        color: '#9141ac',
        label: 'Scheduled',
        icon: 'calendar-clock',
        includes: (t) => !t.done && !!due(t),
    },
    {
        id: 'labels',
        color: '#986a44',
        label: 'Labels',
        icon: 'tags',
        includes: () => false,
    },
    {
        id: 'pinboard',
        color: '#ed333b',
        label: 'Pinboard',
        icon: 'pin',
        includes: (t) => !t.done && !!t.is_favorite,
    },
    {
        id: 'all-items',
        color: '#3584e4',
        label: 'All tasks',
        icon: 'tag',
        includes: (t) => !t.done,
    },
    {
        id: 'repeating',
        color: '#9141ac',
        label: 'Repeating',
        icon: 'repeat-2',
        includes: (t) => !t.done && (t.repeat_after ?? 0) > 0,
    },
    {
        id: 'completed',
        color: '#ff7800',
        label: 'Completed',
        icon: 'check-check',
        includes: (t) => !!t.done,
    },
];

export const NEW_TASK = 'new-task';
