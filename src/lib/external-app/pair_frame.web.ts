import {
    connectApp,
    DEFINE_THEME,
    fromWire,
    HOST_READY,
    isFrameReady,
    parseWire,
    receive,
    RESET_ACCESS_TOKEN,
    SET_VIEW,
    toWire,
    type Message,
} from '@/lib/external-app/channel';

export type FramePairing = {
    /** Sent as Reset_Access_Token once the app has said it is ready; held until then. */
    setToken: (token: {accessToken: string; expiresAt?: number}) => void;
    /** Forwarded once the handshake is done; a view before that arrives with the app's own route. */
    setView: (view: string) => void;
    dispose: () => void;
};

/**
 * The web half of the channel, in Collabora Online's PostMessage contract -- the one OpenCloud Web speaks to
 * Collabora: JSON `{MessageId, SendTime, Values}` over window.postMessage.
 *
 *  * The app opens with App_LoadingStatus {Status: "Frame_Ready"}; the host answers Host_PostmessageReady.
 *  * The token is Reset_Access_Token {token, ttl}.
 *  * A message counts only if it came from the frame's window at the origin the app was opened at -- the check
 *    OpenCloud Web makes (isMessageFromIframe), with the origin as well.
 *
 * The rest of the host talks in `{event, data}`; channel.ts translates (toWire / fromWire).
 */

/** One prefix for the whole protocol, so a devtools filter of "plaat" shows it in order. Never the token itself. */
const log = (...args: unknown[]) => console.debug('[plaat host]', ...args);

/**
 * The host's own compiled stylesheet, which the build also writes to a stable name. The app takes it, so its
 * widgets are styled by the same tokens and the same utilities the host renders with, and switch light and dark
 * with it.
 *
 * Sent as text rather than a url: the desktop host is served over http on loopback and a regular app is https,
 * so a cross-origin link is mixed content. Read once per page load; it only changes when the host is rebuilt.
 *
 * `no-cache` because this is the one asset the export does not content-hash -- it has to keep a stable name for
 * this fetch to find it. Without revalidation a returning browser kept handing regular apps the sheet from the
 * previous deploy. `no-cache` revalidates rather than refetching, and the response has a `last-modified`, so
 * after the first load it costs a 304.
 */
let sheet: Promise<string> | undefined;

function collectTheme(): Promise<string> {
    sheet ??= fetch('/theme.css', {cache: 'no-cache'})
        .then((response) => (response.ok ? response.text() : ''))
        .catch(() => '');

    return sheet;
}

/** Pairs the app in `frame`, which was opened at `origin`, under `appId`. */
export function pairFrame(frame: HTMLIFrameElement, origin: string, appId: string): FramePairing {
    let disconnect: (() => void) | undefined;
    let ready = false;
    let pendingToken: {accessToken: string; expiresAt?: number} | null = null;
    let pendingView: string | undefined;

    const post = (wire: object) => frame.contentWindow?.postMessage(JSON.stringify(wire), origin);
    const emit = (message: Message) => post(toWire(message));

    const sendToken = () => {
        if (!pendingToken || !ready) return;
        post({
            MessageId: RESET_ACCESS_TOKEN,
            SendTime: Date.now(),
            Values: {token: pendingToken.accessToken, ttl: String(pendingToken.expiresAt ?? 0)},
        });
        log('token: sent, expires', pendingToken.expiresAt);
        pendingToken = null;
    };

    const onMessage = (event: MessageEvent) => {
        if (event.source !== frame.contentWindow || event.origin !== origin) return;

        const wire = parseWire(event.data);
        if (!wire) return;

        if (isFrameReady(wire)) {
            disconnect?.();
            disconnect = connectApp(appId, emit);
            ready = true;
            log('handshake: Frame_Ready from', event.origin);
            post({MessageId: HOST_READY, SendTime: Date.now()});
            sendToken();
            void collectTheme().then((css) => emit({event: DEFINE_THEME, data: css}));
            if (pendingView) emit({event: SET_VIEW, data: {view: pendingView}});
        }

        receive(appId, fromWire(wire));
    };

    window.addEventListener('message', onMessage);
    log('frame: created', {appId, origin});

    return {
        setToken(token) {
            pendingToken = token;
            sendToken();
        },
        setView(view) {
            pendingView = view;
            log('navigate:', view, ready ? '' : '(not ready yet)');
            if (ready) emit({event: SET_VIEW, data: {view}});
        },
        dispose() {
            window.removeEventListener('message', onMessage);
            disconnect?.();
        },
    };
}
