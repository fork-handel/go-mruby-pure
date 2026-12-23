import { useCallback, useEffect, useState } from 'react';

import { signIn, vikunja, type Api, type Label, type Task } from './api';
import { NEW_TASK, VIEWS } from './views';

/** The view shown and its tasks, kept in Vikunja: every change is sent as it is made. */
export function useTasks(launchToken: string, startView?: string) {
  const [api, setApi] = useState<Api>();
  const [view, setView] = useState(VIEWS.find((v) => v.id === startView)?.id ?? 'inbox');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));

  useEffect(() => {
    signIn(launchToken)
      .then((session) => setApi(vikunja(session)))
      .catch(fail);
  }, [launchToken]);

  const load = useCallback(() => {
    if (!api) return;
    const current = VIEWS.find((v) => v.id === view);
    setError('');
    if (current?.load) current.load(api).then(setTasks).catch(fail);
    else api.labels().then(setLabels).catch(fail);
  }, [api, view]);

  useEffect(load, [load]);

  /** A control of the host's was pressed: a sidebar entry, or "New task". */
  const activate = (id: string) => {
    if (id === NEW_TASK) return setAdding(true);
    if (VIEWS.some((v) => v.id === id)) setView(id);
  };

  return {
    ready: !!api,
    view,
    setView,
    activate,
    tasks,
    labels,
    adding,
    closeAdd: () => setAdding(false),
    error,
    toggle: (task: Task) => api?.patch(task.id, { done: !task.done }).then(load).catch(fail),
    pin: (task: Task) => api?.patch(task.id, { is_favorite: !task.is_favorite }).then(load).catch(fail),
    add: async (title: string) => {
      const inbox = await api?.inbox();
      if (!api || !inbox) return fail(new Error('There is no Inbox project to add the task to'));
      await api.add(inbox.id, title).catch(fail);
      setAdding(false);
      setView('inbox');
      load();
    },
  };
}
