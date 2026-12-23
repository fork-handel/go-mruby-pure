/**
 * The host/app channel. Both ends are listeners: a message is an event name
 * and whatever JSON the two ends agree on, the same way the GTK bridge posts a
 * model and takes back an id.
 *
 * Nothing here knows about comlink, iframes or React -- the hosts
 * (src/lib/external-app/pair_*.ts) supply a transport and register it per app id, so
 * anything can reach a running app without holding a reference to it. That is
 * what lets a contributed nav entry fire at the app that declared it.
 */
export type Message = {event: string; data?: unknown};

export type Emit = (message: Message) => void;

/**
 * Each side of the channel exposes this and wraps the other's. Symmetric, so
 * the theme and the view are messages rather than methods.
 *
 * Both halves share one endpoint, which Comlink supports: `expose` ignores a
 * message with no recognised `type` (comlink.ts's `default: return`) and its
 * replies carry only an id, while `wrap` ignores any id it is not waiting on.
 * Requests and replies therefore never cross. Nothing is proxied or
 * transferred, which is what lets this work over the native bridge at all --
 * react-native-webview-rpc JSON-encodes every message, so a MessagePort (and
 * so `Comlink.proxy`) cannot cross it.
 */
export type Door = {
    emit: (message: Message) => void | Promise<void>;
};

/** The app's half: the door, plus who it says it is. */
export type Guest = Door & {
    hello: () => Promise<{appId: string}>;
};

/** Host -> app: the theme tokens, so the app keeps its CSS in parity. */
export const DEFINE_THEME = 'DEFINE_THEME';

/** Host -> app: show this view, instead of routing and reloading the frame. */
export const SET_VIEW = 'SET_VIEW';

/** Host -> app: a host-rendered control the app contributed was used. */
export const ACTIVATE = 'ACTIVATE';

/** App -> host: register these extensions. Held by the app until it is paired. */
export const CONTRIBUTE = 'CONTRIBUTE';

/** App -> host: the chrome this app wants around it, e.g. a wider sidebar. */
export const DEFINE_CHROME = 'DEFINE_CHROME';

const live = new Map<string, Emit>();
const listeners = new Set<(appId: string, message: Message) => void>();

/** A paired app. Returns the teardown the host calls when it unmounts. */
export function connectApp(appId: string, emit: Emit) {
    live.set(appId, emit);
    return () => {
        // Only if it is still ours: a remount pairs before the old one tears down.
        if (live.get(appId) === emit) live.delete(appId);
    };
}

export const isAppLive = (appId: string) => live.has(appId);

/** Sends to a running app. False when it is not mounted, so the caller can route first. */
export function emitTo(appId: string, event: string, data?: unknown) {
    const emit = live.get(appId);
    if (!emit) return false;
    emit({event, data});
    return true;
}

/** Host side of the same door: a host calls this with whatever an app sent. */
export function receive(appId: string, message: Message) {
    for (const listener of listeners) listener(appId, message);
}

export function subscribe(listener: (appId: string, message: Message) => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/**
 * The wire is Collabora Online's PostMessage contract -- JSON `{MessageId, SendTime, Values}`, as OpenCloud Web
 * speaks it to Collabora -- and the host talks in `{event, data}`. An app's MessageId is the event and its Values
 * the data, and the other way round, so Collabora's own messages (Doc_ModifiedStatus, UI_Close, ...) and the
 * host's (DEFINE_THEME, SET_VIEW, ACTIVATE, CONTRIBUTE, ...) share one wire. Values is an object, so a bare value
 * travels as `{data}`.
 */
export type Wire = {MessageId: string; SendTime?: number; Values?: Record<string, unknown>};

export const toWire = ({event, data}: Message): Wire => ({
    MessageId: event,
    SendTime: Date.now(),
    Values:
        data !== null && typeof data === 'object' && !Array.isArray(data)
            ? (data as Record<string, unknown>)
            : data === undefined
              ? undefined
              : {data},
});

export const fromWire = ({MessageId, Values}: Wire): Message => ({
    event: MessageId,
    data: Values && Object.keys(Values).length === 1 && 'data' in Values ? Values.data : Values,
});

/** Parses what an app posted; undefined for anything that is not a message of the contract. */
export function parseWire(raw: unknown): Wire | undefined {
    try {
        const wire = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return typeof wire?.MessageId === 'string' ? (wire as Wire) : undefined;
    } catch {
        return undefined;
    }
}

/** The handshake of the contract: the app's first word, and the host's answer. */
export const FRAME_STATUS = 'App_LoadingStatus';
export const HOST_READY = 'Host_PostmessageReady';
export const RESET_ACCESS_TOKEN = 'Reset_Access_Token';
export const isFrameReady = (wire: Wire) => wire.MessageId === FRAME_STATUS && wire.Values?.Status === 'Frame_Ready';
