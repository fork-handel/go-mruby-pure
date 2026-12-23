import type {RefObject} from 'react';
import type {WebView, WebViewMessageEvent} from 'react-native-webview';
import {
    connectApp,
    fromWire,
    HOST_READY,
    isFrameReady,
    parseWire,
    receive,
    SET_VIEW,
    toWire,
    type Message,
} from '@/lib/external-app/channel';

export type FramePairing = {
    /** The WebView's onMessage. */
    onMessage: (event: WebViewMessageEvent) => void;
    /** Forwarded once the handshake is done; a view before that arrives with the app's own route. */
    setView: (view: string) => void;
    dispose: () => void;
};

/**
 * The native half of the channel, in Collabora Online's PostMessage contract (see pair_frame.web.ts): JSON
 * `{MessageId, SendTime, Values}`, the app opening with Frame_Ready and the host answering Host_PostmessageReady.
 *
 * The bridge is point-to-point, and no origin reaches us. What does is nativeEvent.url, set natively on every
 * message and not forgeable by the page, so the sender is checked per message. Its limit, stated because it is
 * easy to assume otherwise: the url is the WebView's current document, so a frame nested inside the app reports
 * the app's url. Nested frames have to be refused app-side.
 *
 * There is no theme to push: native styling is not the app's stylesheet.
 */

/** Pairs the app in the WebView behind `webView`, which was opened at `origin`, under `appId`. */
export function pairFrame(webView: RefObject<WebView | null>, origin: string, appId: string): FramePairing {
    let disconnect: (() => void) | undefined;
    let ready = false;
    let pendingView: string | undefined;

    // The app listens on window for a "message" event, as in a browser, so the event is made there.
    const post = (wire: object) => {
        const data = JSON.stringify(wire);
        webView.current?.injectJavaScript(
            `window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(data)},origin:${JSON.stringify(origin)}}));true;`,
        );
    };
    const emit = (message: Message) => post(toWire(message));

    return {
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

            const wire = parseWire(event.nativeEvent.data);
            if (!wire) return;

            if (isFrameReady(wire)) {
                disconnect?.();
                disconnect = connectApp(appId, emit);
                ready = true;
                post({MessageId: HOST_READY, SendTime: Date.now()});
                if (pendingView) emit({event: SET_VIEW, data: {view: pendingView}});
            }

            receive(appId, fromWire(wire));
        },
        setView(view) {
            pendingView = view;
            if (ready) emit({event: SET_VIEW, data: {view}});
        },
        dispose() {
            disconnect?.();
        },
    };
}
