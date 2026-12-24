import { useCallback, useEffect, useMemo, useState } from 'react';

import { openDatabase } from '@/db';
import { observeTasks, pull, relocate } from '@/db/sync';

import { listView, signIn, vikunja, type Api, type Label, type Task } from '@/client/tasks/api';
import type { Move } from '@/utils/tasks/tree';
import { VIEWS } from '@/utils/tasks/views';

/** Who a Vikunja session is, from its token (a JWT). */
function userOf(token: string) {
  const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
  return String(claims.id ?? claims.username);
}

/** The view shown and its tasks: read from Vikunja into the user's database, which the list is drawn from; every change is sent to Vikunja as it is made. */
export function useTasks(launchToken: string, startView?: string) {
  const [api, setApi] = useState<Api>();
  const [user, setUser] = useState('');
  // One database per user of Vikunja: the page is on one origin for every user of this browser.
  const db = useMemo(() => (user ? openDatabase(user) : null), [user]);
  const [view, setView] = useState(VIEWS.find((v) => v.id === startView)?.id ?? 'inbox');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [error, setError] = useState('');

  // The list is the table, in the project's own order in the Inbox and in the view's otherwise.
  useEffect(() => {
    if (!db) return;
    const sub = observeTasks(db, view === 'inbox' ? 'position' : 'seq').subscribe(setTasks);
    return () => sub.unsubscribe();
  }, [db, view]);

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));

  useEffect(() => {
    signIn(launchToken)
      .then((session) => {
        setUser(userOf(session.token));
        setApi(vikunja(session));
      })
      .catch(fail);
  }, [launchToken]);

  const load = useCallback(() => {
    if (!api || !db) return;
    const current = VIEWS.find((v) => v.id === view);
    setError('');
    if (current?.load) current.load(api).then((loaded) => pull(db, loaded)).catch(fail);
    else api.labels().then(setLabels).catch(fail);
  }, [api, db, view]);

  useEffect(load, [load]);

  /** A sidebar entry of the host's was pressed. */
  const activate = (id: string) => {
    if (VIEWS.some((v) => v.id === id)) setView(id);
  };

  return {
    ready: !!api && !!db,
    view,
    setView,
    activate,
    tasks,
    labels,
    error,
    toggle: (task: Task) => api?.patch(task.id!, { done: !task.done }).then(load).catch(fail),
    pin: (task: Task) => api?.patch(task.id!, { is_favorite: !task.is_favorite }).then(load).catch(fail),
    /**
     * A task was dropped under a new parent, and (in a list of its own order) between two others. The database changes
     * at once, and the list with it; Vikunja is told after, and if it refuses, what Vikunja has is read again.
     */
    move: async ({ task, parent, place, prev, next }: Move) => {
      if (!api || !db) return;
      const from = task.related_tasks?.parenttask?.[0]?.id ?? null;
      const position = !place ? task.position : next === undefined ? (prev ?? 0) + 65_536 : prev === undefined ? next / 2 : (prev + next) / 2;

      await relocate(db, task.id!, parent, place ? position : undefined);

      try {
        if (from !== parent) await api.reparent(task.id!, from, parent);
        if (place) {
          const inbox = await api.inbox();
          const view = inbox && listView(inbox);
          if (view) await api.reposition(task.id!, view.id!, position!);
        }
      } catch (e) {
        fail(e);
        load();
      }
    },
    /** Adds the task to the Inbox; a failure is thrown for the dialog that asked to show. */
    add: async (title: string) => {
      const inbox = await api?.inbox();
      if (!api || !inbox) throw new Error('There is no Inbox project to add the task to');
      await api.add(inbox.id!, title);
      setView('inbox');
      load();
    },
  };
}
