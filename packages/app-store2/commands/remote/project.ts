import type {Project, ProjectView} from '@/client/tasks/types';

/**
 * Remote project commands (Vikunja: `pkg/models/project.go`, `pkg/models/project_view.go`).
 * Skeleton only — see `commands/remote/task.ts`.
 */

export const fetchProject = async (
    dbKey: string,
    projectId: number,
    fetchOnly = false,
): Promise<{project?: Project; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/project.fetchProject');
};

export const fetchProjects = async (
    dbKey: string,
    search?: string,
    fetchOnly = false,
): Promise<{projects?: Project[]; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/project.fetchProjects');
};

export const createProject = async (
    dbKey: string,
    fields: Partial<Project>,
): Promise<{project?: Project; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/project.createProject');
};

export const updateProject = async (
    dbKey: string,
    projectId: number,
    fields: Partial<Project>,
): Promise<{project?: Project; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/project.updateProject');
};

export const deleteProject = async (dbKey: string, projectId: number): Promise<{error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/project.deleteProject');
};

export const fetchProjectViews = async (
    dbKey: string,
    projectId: number,
    fetchOnly = false,
): Promise<{views?: ProjectView[]; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/project.fetchProjectViews');
};

export const createProjectView = async (
    dbKey: string,
    projectId: number,
    fields: Partial<ProjectView>,
): Promise<{view?: ProjectView; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/project.createProjectView');
};

export const updateProjectView = async (
    dbKey: string,
    projectId: number,
    viewId: number,
    fields: Partial<ProjectView>,
): Promise<{view?: ProjectView; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/project.updateProjectView');
};

export const deleteProjectView = async (
    dbKey: string,
    projectId: number,
    viewId: number,
): Promise<{error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/project.deleteProjectView');
};
