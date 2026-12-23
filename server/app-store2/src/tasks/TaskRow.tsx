import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkCheckButton from '@plaatfm/ui/GtkCheckButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import type { Task } from './api';

interface TaskRowProps {
  task: Task;
  onToggle: () => void;
  onRemove: () => void;
}

export function TaskRow({ task, onToggle, onRemove }: TaskRowProps) {
  return (
    <AdwActionRow
      title={task.title}
      className={task.done ? 'opacity-50' : undefined}
      prefix={<GtkCheckButton checked={task.done} label={`Done: ${task.title}`} onPress={onToggle} />}
      suffix={
        <GtkButton variant='destructive-action' accessibilityLabel={`Remove ${task.title}`} onPress={onRemove}>
          <GtkLabel>Remove</GtkLabel>
        </GtkButton>
      }
    />
  );
}
