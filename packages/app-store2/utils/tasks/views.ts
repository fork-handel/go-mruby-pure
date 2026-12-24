import type { IconName } from '@plaatfm/ui/GtkImage';

import type { Api, Task } from '@/client/tasks/api';

// Vikunja spells an unset date as Go's zero time.
const UNSET = '0001-01-01T00:00:00Z';
export const dueOf = (task: Task) => (task.due_date && task.due_date !== UNSET ? task.due_date : null);

export type View = {
  id: string;
  label: string;
  icon: IconName;
  /** What the view shows: a filter over the user's tasks. Labels is a list of its own. */
  load?: (api: Api) => Promise<Task[]>;
};

const today = () => new Date().toISOString().slice(0, 10);

// The sidebar's entries are app chrome, not records: fixed filters over the task set, as Planify has them.
export const VIEWS: readonly View[] = [
  {
    id: 'inbox',
    label: 'Inbox',
    icon: 'inbox',
    load: async (api) => {
      const inbox = await api.inbox();
      return inbox ? api.inProject(inbox) : [];
    },
  },
  { id: 'today', label: 'Today', icon: 'sun', load: async (api) => (await api.open('due_date')).filter((t) => dueOf(t) && dueOf(t)!.slice(0, 10) <= today()) },
  { id: 'scheduled', label: 'Scheduled', icon: 'calendar-clock', load: async (api) => (await api.open('due_date')).filter((t) => dueOf(t)) },
  { id: 'labels', label: 'Labels', icon: 'tags' },
  { id: 'pinboard', label: 'Pinboard', icon: 'pin', load: async (api) => (await api.open('due_date')).filter((t) => t.is_favorite) },
  { id: 'all-items', label: 'All tasks', icon: 'tag', load: (api) => api.open('due_date') },
  { id: 'repeating', label: 'Repeating', icon: 'repeat-2', load: async (api) => (await api.open('due_date')).filter((t) => (t.repeat_after ?? 0) > 0) },
  { id: 'completed', label: 'Completed', icon: 'check-check', load: (api) => api.done() },
];

export const NEW_TASK = 'new-task';
