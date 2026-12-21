type Handler = (payload?: any) => unknown;

const handlers = new Map<string, Handler>();
const subscribers = new Map<string, Set<(payload?: any) => void>>();

/** Register the handler a `request` for `method` runs. Returns its remover. */
export function handle(method: string, handler: Handler) {
  handlers.set(method, handler);
  return () => {
    if (handlers.get(method) === handler) handlers.delete(method);
  };
}

/** Ask for `method` to be done; resolves with what its handler returns. */
export async function request<T = any>(method: string, payload?: unknown): Promise<T> {
  const handler = handlers.get(method);
  if (!handler) throw new Error(`No handler for "${method}"`);
  return (await handler(payload)) as T;
}

export function publish(topic: string, payload?: unknown) {
  subscribers.get(topic)?.forEach((subscriber) => subscriber(payload));
}

/** Returns the unsubscribe function. */
export function subscribe(topic: string, subscriber: (payload?: any) => void) {
  const set = subscribers.get(topic) ?? new Set();
  set.add(subscriber);
  subscribers.set(topic, set);
  return () => {
    set.delete(subscriber);
  };
}

export const useExtensionBus = () => ({ publish, subscribe, request });
