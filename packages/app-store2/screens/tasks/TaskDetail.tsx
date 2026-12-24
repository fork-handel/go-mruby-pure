import {useMemo} from 'react';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import {useRouter} from 'expo-router';

import {TaskDetailPane} from '@/components/tasks/TaskDetailPane';
import {updateTask} from '@/commands/remote/task';
import {setTaskDoneLocally} from '@/commands/local/task';
import {getCurrentTasksDbKey} from '@/init/tasks';
import {observeLabels} from '@/queries/servers/label';
import {observeProjects} from '@/queries/servers/project';
import {observeAllTasks, observeTask} from '@/queries/servers/task';

import type {Database} from '@nozbe/watermelondb';
import type VikunjaLabelModel from '@/database/models/label';
import type VikunjaProjectModel from '@/database/models/project';
import type VikunjaTaskModel from '@/database/models/task';

/** One task's detail pane (Planify Layouts/ItemSidebarView): observed task + its labels/project/subtasks, edits via commands. */
function TaskDetailInner({
    taskId,
    task,
    taskModels = [],
    labelModels = [],
    projectModels = [],
}: {
    taskId: string;
    task?: VikunjaTaskModel;
    taskModels?: VikunjaTaskModel[];
    labelModels?: VikunjaLabelModel[];
    projectModels?: VikunjaProjectModel[];
}) {
    const router = useRouter();
    const dbKey = getCurrentTasksDbKey();

    const current = useMemo(() => task?.toTask(), [task]);
    const subtasks = useMemo(
        () =>
            taskModels
                .map((row) => row.toTask())
                .filter((t) => (t.related_tasks?.parenttask ?? []).some((p) => String(p.id) === taskId)),
        [taskModels, taskId],
    );
    const labels = useMemo(
        () =>
            labelModels.map((row) => ({
                id: row.remoteId,
                title: row.title,
                hex_color: row.hexColor ?? '',
            })),
        [labelModels],
    );
    const project = useMemo(
        () => projectModels.find((p) => current && p.remoteId === current.project_id)?.toProject(),
        [projectModels, current],
    );

    if (!current) {
        return <AdwStatusPage title='Task' description='Loading…' />;
    }

    return (
        <TaskDetailPane
            task={current}
            project={project}
            labels={labels}
            subtasks={subtasks}
            attachments={current.attachments ?? []}
            onToggleDone={(t) => {
                void setTaskDoneLocally(dbKey, String(t.id), !t.done);
                void updateTask(dbKey, t.id!, {done: !t.done});
            }}
            onDescriptionChange={(description) => {
                void updateTask(dbKey, current.id!, {description});
            }}
            onToggleSubtask={(t) => {
                void setTaskDoneLocally(dbKey, String(t.id), !t.done);
                void updateTask(dbKey, t.id!, {done: !t.done});
            }}
            onAddSubtask={() => router.push('/tasks/new-task' as never)}
            onHistory={() => router.push('/tasks/item-history' as never)}
        />
    );
}

const enhance = withObservables(['taskId'], ({database, taskId}: {database: Database; taskId: string}) => ({
    task: observeTask(database, taskId),
    taskModels: observeAllTasks(database),
    labelModels: observeLabels(database),
    projectModels: observeProjects(database),
}));

const Enhanced = withDatabase(enhance(TaskDetailInner));

export function TaskDetail({taskId}: {taskId: string}) {
    return <Enhanced taskId={taskId} />;
}
