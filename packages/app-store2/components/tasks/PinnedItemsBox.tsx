import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import type {Task} from '@/client/tasks/types';

/** Pinned tasks box (Planify Widgets/PinnedItemsBox): favourited tasks pinned above a project list. */
export function PinnedItemsBox({tasks, onSelect}: {tasks: Task[]; onSelect?: (task: Task) => void}) {
    if (!tasks.length) return null;
    return (
        <AdwPreferencesGroup title='Pinned'>
            {tasks.map((task) => (
                <AdwActionRow
                    key={task.id}
                    title={<GtkLabel>{task.title ?? ''}</GtkLabel>}
                    prefix={<GtkImage name='pin' size={16} />}
                    onPress={onSelect ? () => onSelect(task) : undefined}
                />
            ))}
        </AdwPreferencesGroup>
    );
}
