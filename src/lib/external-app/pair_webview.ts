import type {RefObject} from 'react';
import type {WebView, WebViewMessageEvent} from 'react-native-webview';
import {createWebViewRpcEndpoint} from '@react-native-webview-rpc/native';
import * as Comlink from 'comlink';
import {connectApp, receive, SET_VIEW, type Guest, type Message} from '@/lib/external-app/channel';

/**
 * The native half of the channel: pairing an app running in a WebView.
 *
 * No port is handed over: the bridge is already point-to-point, and no origin
 * reaches us -- the endpoint reports a constant for it, so Comlink's own
 * allowedOrigins cannot help. What we do get is nativeEvent.url, set natively
 * on every message and not forgeable by the page, so the sender is checked per
 * message rather than once at a handshake.
 *
 * Its limit, stated because it is easy to assume otherwise: the url is the
 * WebView's current document, so a frame nested inside the app reports the
 * app's url. Nested frames have to be refused app-side.
 */

export type WebViewPairing = {
    /** The WebView's onMessage. */
    onMessage: (event: WebViewMessageEvent) => void;
    setView: (view: string) => void;
    dispose: () => void;
};

/** Pairs the app in the WebView behind `webView`, which was opened at `origin`, under `appId`. */
export function pairWebView(webView: RefObject<WebView | null>, origin: string, appId: string): WebViewPairing {
    const endpoint = createWebViewRpcEndpoint(webView);
    const guest = Comlink.wrap<Guest>(endpoint);

    // Our half of the door, on the same endpoint: Comlink keeps requests and
    // replies apart by itself, and nothing is proxied -- the bridge
    // JSON-encodes every message, so a MessagePort could not cross it.
    Comlink.expose({emit: (message: Message) => receive(appId, message)}, endpoint);

    // There is no theme to push: native styling is not the app's stylesheet.
    const disconnect = connectApp(appId, (message) => void guest.emit(message));

    void guest
        .hello()
        .then((hello) => console.debug('pair: paired with', hello))
        .catch(() => {});

    return {
        // The library dispatches whatever arrives; this is the check it leaves out.
        onMessage(event) {
            let sender: string;
            try {
                sender = new URL(event.nativeEvent.url).origin;
            } catch {
                return;
            }

            if (sender !== origin) {
                console.warn('pair: refused message from', sender);
                return;
            }

            endpoint.onMessage(event);
        },
        setView(view) {
            void guest.emit({event: SET_VIEW, data: {view}});
        },
        dispose() {
            disconnect();
        },
    };
}
