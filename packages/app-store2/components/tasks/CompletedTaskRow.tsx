import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import GtkCheckButton from '@plaatfm/ui/GtkCheckButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import type {Task} from '@/client/tasks/types';

/** A completed task (Planify Widgets/CompletedTaskRow): checked, dimmed, with its completion date. */
export function CompletedTaskRow({task}: {task: Task}) {
    const when = task.done_at
        ? new Date(task.done_at).toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'short',
          })
        : '';
    return (
        <AdwActionRow
            title={<GtkLabel dimmed>{task.title ?? ''}</GtkLabel>}
            subtitle={when || undefined}
            prefix={<GtkCheckButton checked label={`Completed: ${task.title ?? ''}`} onPress={() => {}} />}
        />
    );
}
