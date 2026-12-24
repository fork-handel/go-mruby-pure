import type {Label, Project, Task} from './types';

export type {Label, Project, ProjectView, Task, User} from './types';
export type * from './types';

/** The list view of a project: the one whose order is the project's own. */
export const listView = (project: Project) => project.views?.find((v) => v.view_kind === 'list');

type Page<T> = {items: T[] | null};

/** The sign-in: the launch's token for a Vikunja session of the same user (app-store2's /vikunja/session), and where Vikunja is. */
export async function signIn(token: string): Promise<{token: string; url: string}> {
    const res = await fetch('/vikunja/session', {
        method: 'POST',
        headers: {authorization: `Bearer ${token}`},
    });
    if (!res.ok) {
        throw new Error(`Vikunja sign-in failed (${res.status}): ${await res.text()}`);
    }
    return res.json();
}

/** Vikunja's v2 API, as the signed-in user. */
export function vikunja({token, url}: {token: string; url: string}) {
    const call = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
        const res = await fetch(`${url}/api/v2${path}`, {
            method,
            headers: {
                authorization: `Bearer ${token}`,
                ...(body ? {'content-type': 'application/json'} : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
        });
        if (!res.ok) {
            throw new Error(`Vikunja ${method} ${path}: ${res.status} ${await res.text()}`);
        }
        return res.status === 204 ? (undefined as T) : res.json();
    };

    const tasks = async (params: Record<string, string>) =>
        (await call<Page<Task>>('GET', `/tasks?${new URLSearchParams({per_page: '50', ...params})}`)).items ?? [];

    return {
        /** The Inbox is the project of that name: where Quick Add puts a task. */
        inbox: async () => (await call<Page<Project>>('GET', '/projects?s=inbox')).items?.[0],
        open: (sort: string) => tasks({filter: 'done = false', sort_by: sort}),
        done: () => tasks({filter: 'done = true', sort_by: 'done_at', order_by: 'desc'}),
        /** A project's open tasks in the order of its list view: Vikunja sorts by position only through a view. */
        inProject: async (project: Project) => {
            const view = listView(project);
            if (!view) return [];
            return (
                (
                    await call<Page<Task>>(
                        'GET',
                        `/projects/${project.id}/views/${view.id}/tasks?${new URLSearchParams({
                            filter: 'done = false',
                            sort_by: 'position',
                        })}`,
                    )
                ).items ?? []
            );
        },
        labels: async () => (await call<Page<Label>>('GET', '/labels')).items ?? [],
        add: (project: number, title: string) => call<Task>('POST', `/projects/${project}/tasks`, {title}),
        /** Makes `task` a subtask of `parent`, leaving the parent it had: a task has one, so the old link goes. */
        reparent: async (task: number, from: number | null, to: number | null) => {
            if (from !== null) {
                await call<void>('DELETE', `/tasks/${from}/relations/subtask/${task}`);
            }
            if (to !== null) {
                await call<unknown>('POST', `/tasks/${to}/relations`, {
                    other_task_id: task,
                    relation_kind: 'subtask',
                });
            }
        },
        /** Places a task at a position in a view. Positions are floats: between two neighbours is their midpoint. */
        reposition: (task: number, view: number, position: number) =>
            call<unknown>('PUT', `/tasks/${task}/position`, {
                task_id: task,
                project_view_id: view,
                position,
            }),
        patch: (task: number, fields: Partial<Omit<Task, 'id'>>) => call<Task>('PATCH', `/tasks/${task}`, fields),
        getTask: (task: number) => call<Task>('GET', `/tasks/${task}`),
        listTasks: (params: Record<string, string>) => tasks(params),
        inView: async (project: number, view: number, params: Record<string, string> = {}) =>
            (
                await call<Page<Task>>(
                    'GET',
                    `/projects/${project}/views/${view}/tasks?${new URLSearchParams({
                        per_page: '50',
                        filter: 'done = false',
                        sort_by: 'position',
                        ...params,
                    })}`,
                )
            ).items ?? [],
        create: (project: number, fields: Partial<Task>) => call<Task>('POST', `/projects/${project}/tasks`, fields),
        remove: (task: number) => call<void>('DELETE', `/tasks/${task}`),
        restore: (task: number) => call<Task>('POST', `/tasks/${task}/restore`),
        duplicate: (task: number) => call<Task>('POST', `/tasks/${task}/duplicate`),
        createRelation: (task: number, kind: string, other: number) =>
            call<unknown>('POST', `/tasks/${task}/relations`, {
                other_task_id: other,
                relation_kind: kind,
            }),
        deleteRelation: (task: number, kind: string, other: number) =>
            call<void>('DELETE', `/tasks/${task}/relations/${kind}/${other}`),
        addLabel: (task: number, label: number) => call<unknown>('POST', `/tasks/${task}/labels`, {label_id: label}),
        removeLabel: (task: number, label: number) => call<void>('DELETE', `/tasks/${task}/labels/${label}`),
        setAssignees: (task: number, userIds: number[]) =>
            call<unknown>('PUT', `/tasks/${task}/assignees/bulk`, {
                assignees: userIds,
            }),
    };
}

export type Api = ReturnType<typeof vikunja>;
