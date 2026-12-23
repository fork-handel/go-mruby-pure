import { useCallback, useEffect, useMemo, useState } from 'react';

import { signIn, vikunja, type Project, type Task } from './api';

/** The user's projects and the tasks of the one open, kept in Vikunja: every change is sent as it is made. */
export function useTasks(launchToken: string) {
  const [client, setClient] = useState<ReturnType<typeof vikunja>>();
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<number>();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));

  useEffect(() => {
    signIn(launchToken)
      .then(async (session) => {
        const api = vikunja(session);
        const all = await api.projects();
        setClient(api);
        setProjects(all);
        setProject(all[0]?.id);
      })
      .catch(fail);
  }, [launchToken]);

  const load = useCallback(() => {
    if (!client || project === undefined) return;
    client.tasks(project).then(setTasks).catch(fail);
  }, [client, project]);

  useEffect(load, [load]);

  const actions = useMemo(
    () => ({
      add: () => {
        const title = draft.trim();
        if (!client || project === undefined || !title) return;
        setDraft('');
        client.add(project, title).then(load).catch(fail);
      },
      toggle: (task: Task) => client?.setDone(task.id, !task.done).then(load).catch(fail),
      remove: (task: Task) => client?.remove(task.id).then(load).catch(fail),
    }),
    [client, project, draft, load],
  );

  return { projects, project, setProject, tasks, draft, setDraft, error, ready: !!client, ...actions };
}
