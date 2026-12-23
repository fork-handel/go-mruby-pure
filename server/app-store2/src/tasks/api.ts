export type Project = { id: number; title: string };
export type Task = { id: number; title: string; done: boolean };

type Page<T> = { items: T[] | null };

/** The sign-in: the launch's token for a Vikunja session of the same user (app-store2's /vikunja/session), and where Vikunja is. */
export async function signIn(token: string): Promise<{ token: string; url: string }> {
  const res = await fetch('/vikunja/session', { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Vikunja sign-in failed (${res.status}): ${await res.text()}`);
  return res.json();
}

/** Vikunja's v2 API, as the signed-in user. */
export function vikunja({ token, url }: { token: string; url: string }) {
  const call = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const res = await fetch(`${url}/api/v2${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`Vikunja ${method} ${path}: ${res.status} ${await res.text()}`);
    return res.status === 204 ? (undefined as T) : res.json();
  };

  return {
    projects: async () => (await call<Page<Project>>('GET', '/projects')).items ?? [],
    tasks: async (project: number) => (await call<Page<Task>>('GET', `/projects/${project}/tasks`)).items ?? [],
    add: (project: number, title: string) => call<Task>('POST', `/projects/${project}/tasks`, { title }),
    setDone: (task: number, done: boolean) => call<Task>('PATCH', `/tasks/${task}`, { done }),
    remove: (task: number) => call<void>('DELETE', `/tasks/${task}`),
  };
}
