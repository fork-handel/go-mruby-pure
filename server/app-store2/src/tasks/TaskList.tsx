import { useMemo, useState } from 'react';
import { View } from 'react-native';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';

import type { Task } from './api';
import { TaskRow } from './TaskRow';
import { flatten, nest } from './tree';

interface TaskListProps {
  title: string;
  tasks: Task[];
  onToggle: (task: Task) => void;
  onPin: (task: Task) => void;
}

/** A view's tasks, subtasks nested under their parent and open unless collapsed. */
export function TaskList({ title, tasks, onToggle, onPin }: TaskListProps) {
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const rows = useMemo(() => flatten(nest(tasks), collapsed), [tasks, collapsed]);

  const toggleOpen = (id: number) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  if (!tasks.length) return <AdwStatusPage icon='list-todo' title='Nothing here' description='No tasks match this view.' compact />;

  return (
    <AdwPreferencesGroup title={title}>
      {rows.map(({ task, depth }) => (
        <View key={task.id} style={{ marginStart: depth * 28 }}>
          <TaskRow task={task} open={!collapsed.has(task.id)} onOpen={() => toggleOpen(task.id)} onToggle={() => onToggle(task)} onPin={() => onPin(task)} />
        </View>
      ))}
    </AdwPreferencesGroup>
  );
}
