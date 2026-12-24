import {useEffect, useMemo, useState} from 'react';
import {router} from 'expo-router';
import {View} from 'react-native';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import {Labels} from '@/components/tasks/Labels';
import {TaskList} from '@/components/tasks/TaskList';
import {TaskDragSurface} from '@/components/tasks/TaskDragSurface';
import {fetchTasksForView, updateTask} from '@/commands/remote/task';
import {setTaskDoneLocally, setTaskFavoriteLocally} from '@/commands/local/task';
import {executeTaskMove} from '@/commands/task_move';
import {getCurrentTasksDbKey, getTasksOrigin} from '@/init/tasks';
import {useHost} from '@/hooks/tasks/useHost';
import {observeLabels} from '@/queries/servers/label';
import {observeProjectIdByTitle} from '@/queries/servers/project';
import {observeAllTasks} from '@/queries/servers/task';
import {NEW_TASK, VIEWS} from '@/utils/tasks/views';

import type {Database} from '@nozbe/watermelondb';
import type VikunjaLabelModel from '@/database/models/label';
import type VikunjaProjectModel from '@/database/models/project';
import type VikunjaTaskModel from '@/database/models/task';
import type {Task} from '@/client/tasks/api';

type Props = {
    view?: string;
    taskModels?: VikunjaTaskModel[];
    labelModels?: VikunjaLabelModel[];
    inboxProject?: VikunjaProjectModel;
};

/**
 * Tasks: the signed-in user's Vikunja. Data state is RxJS observables from
 * `queries/servers/*` injected with withObservables; this view only chooses
 * the current view, fires the fetch sync trigger, and calls commands.
 */
function TasksInner({view: routeView, taskModels = [], labelModels = [], inboxProject}: Props) {
    const [view, setView] = useState(routeView && VIEWS.some((v) => v.id === routeView) ? routeView : 'inbox');
    const dbKey = getCurrentTasksDbKey();

    const host = useHost(getTasksOrigin(), {
        onActivate: (id) => (id === NEW_TASK ? router.push('/tasks/new-task' as never) : setView(id)),
        onView: setView,
    });

    // The host's url never moves, so it cannot tell which sidebar entry is current: say so.
    useEffect(() => host.setActive(view), [view]);

    // Sync trigger: fetch the view's tasks into the database; the screen renders the observable.
    useEffect(() => {
        void fetchTasksForView(dbKey, view);
    }, [dbKey, view]);

    const current = VIEWS.find((v) => v.id === view) ?? VIEWS[0];
    const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
    const tasks = useMemo<Task[]>(() => {
        const all = taskModels.map((row) => row.toTask());
        if (view === 'inbox' && inboxProject) {
            return all.filter((t) => t.project_id === inboxProject.remoteId && !t.done);
        }
        return all.filter((t) => current.includes(t, today));
    }, [taskModels, view, inboxProject, current, today]);

    const labels = useMemo(
        () =>
            labelModels.map((row) => ({
                id: row.remoteId,
                title: row.title,
                hex_color: row.hexColor ?? '',
            })),
        [labelModels],
    );

    return (
        <TaskDragSurface>
            <AdwClamp>
                <View className='mb-4'>
                    <GtkLabel variant='title-2'>{current.label}</GtkLabel>
                </View>
                {current.id === 'labels' ? (
                    <Labels labels={labels} />
                ) : (
                    <TaskList
                        title={current.label}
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
                        actions={{
                            onPriority: (task) =>
                                void updateTask(dbKey, task.id!, {
                                    priority: ((task.priority ?? 0) % 5) + 1,
                                }),
                            onSchedule: () => router.push('/tasks/date-picker' as never),
                            onLabels: () => router.push('/tasks/label-picker' as never),
                            onReminder: () => router.push('/tasks/date-picker' as never),
                            onDeadline: () => router.push('/tasks/date-picker' as never),
                            onAddSubtask: () => router.push('/tasks/new-task' as never),
                            onToggleSubtask: (task) => {
                                void setTaskDoneLocally(dbKey, String(task.id), !task.done);
                                void updateTask(dbKey, task.id!, {done: !task.done});
                            },
                            onDescriptionChange: (task, description) => void updateTask(dbKey, task.id!, {description}),
                            onHistory: () => router.push('/tasks/item-history' as never),
                        }}
                        onMove={(move) => {
                            void executeTaskMove(dbKey, move);
                        }}
                        reorder={current.id === 'inbox'}
                    />
                )}
            </AdwClamp>
        </TaskDragSurface>
    );
}

const enhanceInbox = withObservables([], ({database}: {database: Database}) => ({
    inboxProject: observeProjectIdByTitle(database, 'inbox'),
}));

const enhanceTasks = withObservables(['view'], ({database, view}: {database: Database; view?: string}) => ({
    taskModels: observeAllTasks(database),
    labelModels: observeLabels(database),
}));

const Enhanced = withDatabase(enhanceInbox(enhanceTasks(TasksInner)));

export function Tasks({view}: {view?: string} = {}) {
    return <Enhanced view={view} />;
}
