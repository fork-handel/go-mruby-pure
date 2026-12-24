import {useEffect, useMemo} from 'react';
import {ScrollView, View} from 'react-native';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import GtkCheckButton from '@plaatfm/ui/GtkCheckButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import {SectionBoard} from '@/components/tasks/SectionBoard';
import {ViewTitle} from '@/components/tasks/ViewTitle';
import {fetchTasks} from '@/commands/remote/task';
import {setTaskDoneLocally} from '@/commands/local/task';
import {getCurrentTasksDbKey} from '@/init/tasks';
import {observeProject} from '@/queries/servers/project';
import {observeTasksInProject} from '@/queries/servers/task';
import {dueOf} from '@/utils/tasks/views';

import type {Database} from '@nozbe/watermelondb';
import type VikunjaProjectModel from '@/database/models/project';
import type VikunjaTaskModel from '@/database/models/task';

/** A project's board (Planify Views/Project/Board): tasks grouped into sections by bucket, "No bucket" for unassigned. */
function ProjectBoardInner({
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
    const sections = useMemo(() => {
        const byBucket = new Map<string, typeof tasks>();
        for (const task of tasks) {
            const key = task.bucket_id ? String(task.bucket_id) : 'none';
            const list = byBucket.get(key) ?? [];
            list.push(task);
            byBucket.set(key, list);
        }
        return [...byBucket.entries()].map(([id, list]) => ({
            id,
            title: id === 'none' ? 'No bucket' : `Bucket ${id}`,
            count: list.length,
            tasks: list,
        }));
    }, [tasks]);

    return (
        <ScrollView className='flex-1 bg-window-bg-color' contentContainerClassName='items-center p-6'>
            <AdwClamp>
                <View className='mb-4'>
                    <ViewTitle title={project?.title ?? 'Project'} subtitle='Board' />
                </View>
                <SectionBoard
                    sections={sections}
                    renderTasks={(sectionId) =>
                        (sections.find((s) => s.id === sectionId)?.tasks ?? []).map((task) => {
                            const due = dueOf(task);
                            return (
                                <AdwActionRow
                                    key={task.id}
                                    title={<GtkLabel dimmed={!!task.done}>{task.title ?? ''}</GtkLabel>}
                                    subtitle={due ? due.slice(0, 10) : undefined}
                                    prefix={
                                        <GtkCheckButton
                                            checked={!!task.done}
                                            label={`Complete ${task.title ?? ''}`}
                                            onPress={() => void setTaskDoneLocally(dbKey, String(task.id), !task.done)}
                                        />
                                    }
                                />
                            );
                        })
                    }
                />
            </AdwClamp>
        </ScrollView>
    );
}

const enhance = withObservables(['projectId'], ({database, projectId}: {database: Database; projectId: string}) => ({
    project: observeProject(database, projectId),
    taskModels: observeTasksInProject(database, projectId),
}));

const Enhanced = withDatabase(enhance(ProjectBoardInner));

export function ProjectBoard({projectId}: {projectId: string}) {
    return <Enhanced projectId={projectId} />;
}
