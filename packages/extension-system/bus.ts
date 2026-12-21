import { BehaviorSubject, filter, map, type Observable } from "rxjs";

/**
 * The extension bus: the single mechanism by which extensions —
 * internal (in-process) and external (over a transport, e.g.
 * postMessage) alike — talk to the application.
 *
 * Extensions never import application code. They `call` host services,
 * `publish` events, and `subscribe` to host events; the application
 * registers handlers for the methods it offers (its @/actions layer)
 * and publishes state changes. Transport (in-process delivery,
 * Comlink-over-MessageChannel, WebView bridge) is an internal detail
 * of the implementations in this package — the bus interface, payload
 * shapes, and this response envelope are the whole contract.
 */
export type ExtensionBusResponse<T> =
  | { ok: true; value: T }
  | { ok: false; error: { code: string; message: string } };

export type ExtensionBusHandler<TPayload = unknown, TResult = unknown> = (
  payload: TPayload,
) => Promise<ExtensionBusResponse<TResult>> | ExtensionBusResponse<TResult>;

/** Shared payload shapes for the host methods/topics defined below. */
export type FileReadTextRequest = { driveId: string; path: string };
export type FileReadBytesRequest = { driveId: string; path: string };
export type FileWriteTextRequest = {
  driveId: string; path: string; content: string; mime?: string; etag?: string; overwrite?: boolean;
};
export type FileRefreshRequest = { driveId: string; path: string };
export type DialogOpenRequest = { screen: string };
export type PickerSaveAsRequest = { driveId: string; path: string; defaultName: string };
export type PickerSaveAsResponse = { path: string; fileName: string } | null;
export type SessionCredentialsResponse = { token?: string } | null;
export type NavigatePreviewRequest = { driveAlias: string; path: string };
export type ServerChangedPayload = string;
export type WebConfigChangedPayload = { yjsServerUrl?: string; copilotRuntimeUrl?: string };
export type UserChangedPayload = { displayName?: string };

/**
 * The bus vocabulary is declared by the packages that speak it, via
 * module augmentation in their own messages.d.ts — the interfaces
 * here are intentionally empty. A call/subscribe to a method or topic
 * nobody has declared does not typecheck (there is deliberately no
 * `unknown` fallback): declare the message in your package's
 * messages.d.ts, with the shared payload types above, and the bus
 * becomes typed for exactly your package's surface.
 */
export interface ExtensionBusRequests {}
export interface ExtensionBusTopics {}

export interface ExtensionBus {
  /** Request/response against a host-registered method. */
  call<K extends keyof ExtensionBusRequests>(
    method: K,
    payload: ExtensionBusRequests[K]["request"],
  ): Promise<ExtensionBusResponse<ExtensionBusRequests[K]["response"]>>;
  /** Fire-and-forget event to subscribers on the other side. */
  publish<T extends keyof ExtensionBusTopics>(topic: T, payload: ExtensionBusTopics[T]): void;
  /** Subscribe to a topic; returns the unsubscribe function. */
  subscribe<T extends keyof ExtensionBusTopics>(topic: T, handler: (payload: ExtensionBusTopics[T]) => void): () => void;
  /**
   * The topic as an RxJS stream, for extensions that want operators
   * (distinctUntilChanged, debounce, combineLatest…) instead of raw
   * callbacks. Replay semantics: a late subscriber immediately receives
   * the current value if the topic has one (see below).
   */
  stream<T extends keyof ExtensionBusTopics>(topic: T): Observable<ExtensionBusTopics[T]>;
  /** Host side: register the handler for a method. Returns its remover. */
  handle<K extends keyof ExtensionBusRequests>(
    method: K,
    handler: ExtensionBusHandler<ExtensionBusRequests[K]["request"], ExtensionBusRequests[K]["response"]>,
  ): () => void;
}

/**
 * Bridge a host observable onto a bus topic: every emission publishes,
 * and because topics are replay subjects the latest value is what a
 * late subscriber sees first. Returns the unsubscribe/dispose.
 */
export function bridgeBusTopic<T extends keyof ExtensionBusTopics>(
  bus: ExtensionBus,
  topic: T,
  source: Observable<ExtensionBusTopics[T]>,
): () => void {
  const sub = source.subscribe((value) => bus.publish(topic, value));
  return () => sub.unsubscribe();
}

const NO_VALUE = Symbol("extension-bus:no-value");

export function createExtensionBus(): ExtensionBus {
  const handlers = new Map<string, ExtensionBusHandler>();
  // One replay subject per topic: subscribe/stream subscribers get the
  // current value immediately (if any was ever published), then every
  // subsequent publish — BehaviorSubject semantics, sentinel-filtered
  // until the first publish.
  const topics = new Map<string, BehaviorSubject<unknown>>();
  const subjectFor = (topic: string) => {
    let subject = topics.get(topic);
    if (!subject) topics.set(topic, (subject = new BehaviorSubject<unknown>(NO_VALUE)));
    return subject;
  };

  return {
    async call<TResult>(method: string, payload?: unknown) {
      const handler = handlers.get(method);
      if (!handler) {
        return { ok: false, error: { code: "no-handler", message: `No handler for "${method}"` } } as ExtensionBusResponse<TResult>;
      }
      try {
        return (await handler(payload)) as ExtensionBusResponse<TResult>;
      } catch (error) {
        return {
          ok: false,
          error: { code: "handler-error", message: error instanceof Error ? error.message : String(error) },
        };
      }
    },
    publish(topic: string, payload?: unknown) {
      subjectFor(topic).next(payload);
    },
    subscribe(topic: string, handler: (payload: any) => void) {
      const sub = subjectFor(topic)
        .pipe(filter((value) => value !== NO_VALUE))
        .subscribe(handler as (value: unknown) => void);
      return () => sub.unsubscribe();
    },
    stream(topic: string) {
      return subjectFor(topic).pipe(
        filter((value) => value !== NO_VALUE),
        map((value) => value as any),
      );
    },
    handle(method: string, handler: ExtensionBusHandler) {
      handlers.set(method, handler);
      return () => {
        if (handlers.get(method) === handler) handlers.delete(method);
      };
    },
  } as unknown as ExtensionBus;
}

/** The shared bus instance: the app registers host handlers on it at boot. */
export const extensionBus: ExtensionBus = createExtensionBus();

export const ok = <T>(value: T): ExtensionBusResponse<T> => ({ ok: true, value });
export const err = (error: unknown): ExtensionBusResponse<never> => ({
  ok: false,
  error: { code: "action-error", message: error instanceof Error ? error.message : String(error) },
});
