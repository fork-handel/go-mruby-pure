import {useEffect, useMemo} from 'react';
import {View} from 'react-native';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import {TaskList} from '@/components/tasks/TaskList';
import {TaskDragSurface} from '@/components/tasks/TaskDragSurface';
import {ViewTitle} from '@/components/tasks/ViewTitle';
import {fetchTasks, updateTask} from '@/commands/remote/task';
import {setTaskDoneLocally, setTaskFavoriteLocally} from '@/commands/local/task';
import {executeTaskMove} from '@/commands/task_move';
import {getCurrentTasksDbKey} from '@/init/tasks';
import {observeProject} from '@/queries/servers/project';
import {observeTasksInProject} from '@/queries/servers/task';

import type {Database} from '@nozbe/watermelondb';
import type VikunjaProjectModel from '@/database/models/project';
import type VikunjaTaskModel from '@/database/models/task';

/** A project's task list (Planify Views/Project/List): project header over its tasks, fetched into the DB as the sync trigger. */
function ProjectTasksInner({
    projectId,
    project,
    taskModels = [],
}: {
    projectId: string;
    project?: VikunjaProjectModel;
    taskModels?: VikunjaTaskModel[];
}) {
    const dbKey = getCurrentTasksDbKey();

    useEffect(() => {
        void fetchTasks(dbKey, {filter: `project_id = ${projectId}`});
    }, [dbKey, projectId]);

    const tasks = useMemo(() => taskModels.map((row) => row.toTask()), [taskModels]);

    return (
        <TaskDragSurface>
            <AdwClamp>
                <View className='mb-4'>
                    <ViewTitle title={project?.title ?? 'Project'} subtitle={project?.description ?? undefined} />
                </View>
                {tasks.length ? (
                    <TaskList
                        title={project?.title ?? 'Project'}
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
                    <GtkLabel dimmed>No tasks yet</GtkLabel>
                )}
            </AdwClamp>
        </TaskDragSurface>
    );
}

const enhance = withObservables(['projectId'], ({database, projectId}: {database: Database; projectId: string}) => ({
    project: observeProject(database, projectId),
    taskModels: observeTasksInProject(database, projectId),
}));

const Enhanced = withDatabase(enhance(ProjectTasksInner));

export function ProjectTasks({projectId}: {projectId: string}) {
    return <Enhanced projectId={projectId} />;
}
