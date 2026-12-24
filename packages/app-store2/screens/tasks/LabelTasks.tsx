import {useEffect, useMemo} from 'react';
import {View} from 'react-native';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import {TaskList} from '@/components/tasks/TaskList';
import {TaskDragSurface} from '@/components/tasks/TaskDragSurface';
import {ViewTitle} from '@/components/tasks/ViewTitle';
import {fetchTasksForView, updateTask} from '@/commands/remote/task';
import {setTaskDoneLocally, setTaskFavoriteLocally} from '@/commands/local/task';
import {executeTaskMove} from '@/commands/task_move';
import {getCurrentTasksDbKey} from '@/init/tasks';
import {observeLabel} from '@/queries/servers/label';
import {observeAllTasks} from '@/queries/servers/task';

import type {Database} from '@nozbe/watermelondb';
import type VikunjaLabelModel from '@/database/models/label';
import type VikunjaTaskModel from '@/database/models/task';

/** Tasks carrying one label (Planify Views/Label/Label): the label header over its (open) tasks. */
function LabelTasksInner({
    labelId,
    label,
    taskModels = [],
}: {
    labelId: string;
    label?: VikunjaLabelModel;
    taskModels?: VikunjaTaskModel[];
}) {
    const dbKey = getCurrentTasksDbKey();

    useEffect(() => {
        void fetchTasksForView(dbKey, 'all-items');
    }, [dbKey]);

    const tasks = useMemo(
        () =>
            taskModels
                .map((row) => row.toTask())
                .filter((t) => !t.done && (t.labels ?? []).some((l) => String(l.id) === labelId)),
        [taskModels, labelId],
    );

    return (
        <TaskDragSurface>
            <AdwClamp>
                <View className='mb-4'>
                    <ViewTitle title={label?.title ?? 'Label'} subtitle={label?.description ?? undefined} />
                </View>
                {tasks.length ? (
                    <TaskList
                        title={label?.title ?? 'Label'}
                        tasks={tasks}
                        onToggle={(task) => {
                            void setTaskDoneLocally(dbKey, String(task.id), !task.done);
                            void updateTask(dbKey, task.id!, {done: !task.done});
                        }}
                        onPin={(task) => {
                            void setTaskFavoriteLocally(dbKey, String(task.id), !task.is_favorite);
                            void updateTask(dbKey, task.id!, {
                                is_favorite: !task.is_favorite,
                            });
                        }}
                        onMove={(move) => {
                            void executeTaskMove(dbKey, move);
                        }}
                        reorder={false}
                    />
                ) : (
                    <GtkLabel dimmed>No open tasks with this label</GtkLabel>
                )}
            </AdwClamp>
        </TaskDragSurface>
    );
}

const enhance = withObservables(['labelId'], ({database, labelId}: {database: Database; labelId: string}) => ({
    label: observeLabel(database, labelId),
    taskModels: observeAllTasks(database),
}));

const Enhanced = withDatabase(enhance(LabelTasksInner));

export function LabelTasks({labelId}: {labelId: string}) {
    return <Enhanced labelId={labelId} />;
}
