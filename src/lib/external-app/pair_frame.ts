import * as Comlink from 'comlink';
import {connectApp, DEFINE_THEME, receive, SET_VIEW, type Guest, type Message} from '@/lib/external-app/channel';

export type FramePairing = {
    /** Posted once the frame has a document from the app's origin; held until then. */
    setToken: (token: {accessToken: string; expiresAt?: number}) => void;
    /** Forwarded once paired; a view before that arrives with the app's own route. */
    setView: (view: string) => void;
    dispose: () => void;
};

/**
 * The web half of the channel: pairing an app running in an iframe, and
 * everything said to it after -- the token, the theme and the view.
 */

const PAIR_READY = 'plaat.pair/ready';
const PAIR_ACCEPT = 'plaat.pair/accept';

/**
 * The same prefix the app's half uses, so one devtools filter of "plaat" shows
 * the whole protocol in order. Never the token itself -- only whether one
 * arrived and when it expires.
 */
const log = (...args: unknown[]) => console.debug('[plaat host]', ...args);

/**
 * The host's own compiled stylesheet, which the build also writes to a stable
 * name. The app injects it, so its widgets are styled by the same tokens and
 * the same utilities the host renders with -- and switches light and dark with
 * it, since the sheet carries those rules too.
 *
 * Sent as text rather than a url: the desktop host is served over http on
 * loopback and a regular app is https, so a cross-origin link is mixed content.
 * Read once per page load; it only changes when the host is rebuilt.
 *
 * `no-cache` because this is the one asset the export does not content-hash --
 * it has to keep a stable name for this fetch to find it. Everything else in
 * `_expo/` carries its hash, so the deployment's week-long `max-age` is right
 * for them and wrong for this: without revalidation a returning browser kept
 * handing regular apps the sheet from the previous deploy, and they stayed on
 * the palette it carried until the week ran out. `no-cache` revalidates
 * rather than refetching, and the response has a `last-modified`, so after
 * the first load it costs a 304.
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
    let guest: Comlink.Remote<Guest> | null = null;
    let disconnect: (() => void) | undefined;
    // Until the frame has loaded its src, contentWindow is about:blank, whose
    // origin is OURS -- so posting to the app's origin throws rather than
    // being ignored. A token that arrives before then waits for the load.
    let loaded = false;
    let pendingToken: {accessToken: string; expiresAt?: number} | null = null;

    const sendToken = () => {
        if (!pendingToken || !loaded || !frame.contentWindow) return;

        frame.contentWindow.postMessage(
            {
                type: 'opencloud:app-token',
                accessToken: pendingToken.accessToken,
                accessTokenTtl: pendingToken.expiresAt,
            },
            origin,
        );
        log('token: posted to', origin, {expiresAt: pendingToken.expiresAt});
        pendingToken = null;
    };

    // Also every in-frame navigation: the new document has its own listener.
    const onLoad = () => {
        loaded = true;
        log('frame: loaded', frame.contentWindow ? '' : '(no content window)');
        sendToken();
    };
    frame.addEventListener('load', onLoad);

    // The app announces itself once its listener is up and we answer with one
    // end of a private channel, addressed to the origin it was opened with --
    // never "*", which would offer the port to whatever it navigated to.
    // `event.source` is also the nested-frame check: a frame inside the app
    // has its own window as source, not the one we created.
    const onMessage = (event: MessageEvent) => {
        if (event.source !== frame.contentWindow) return;
        if (event.data?.kind !== PAIR_READY) return;
        if (event.origin !== origin) {
            console.warn('[plaat host] pair: ready from', event.origin, 'but the frame was opened at', origin);
            return;
        }

        log('pair: ready from', event.origin, event.data);

        const channel = new MessageChannel();
        frame.contentWindow?.postMessage({kind: PAIR_ACCEPT}, origin, [channel.port2]);

        // One channel per frame; a second announcement means it reloaded, and a
        // remount is what gives it a fresh pairing.
        window.removeEventListener('message', onMessage);
        channel.port1.start();

        log('pair: accept sent, port transferred');

        const wrapped = Comlink.wrap<Guest>(channel.port1);
        guest = wrapped;

        // Our half of the door, on the same port Comlink wrapped: it keeps
        // requests and replies apart itself, so one port carries both ways.
        Comlink.expose({emit: (message: Message) => receive(appId, message)}, channel.port1);

        disconnect = connectApp(appId, (message) => void wrapped.emit(message));

        void collectTheme()
            .then((css) => {
                log('theme: sending', css.length, 'bytes of css');
                return wrapped.emit({event: DEFINE_THEME, data: css});
            })
            .then(async () => log('pair: paired with', await wrapped.hello()))
            .catch((error) => console.warn('[plaat host] pair: handshake failed', error));
    };

    window.addEventListener('message', onMessage);
    log('frame: created', {appId, origin});

    return {
        setToken(token) {
            pendingToken = token;
            log('token: queued', {expiresAt: token.expiresAt});
            sendToken();
        },
        setView(view) {
            log('navigate:', view, guest ? '' : '(no guest yet)');
            void guest?.emit({event: SET_VIEW, data: {view}});
        },
        dispose() {
            window.removeEventListener('message', onMessage);
            frame.removeEventListener('load', onLoad);
            disconnect?.();
            guest = null;
        },
    };
}
