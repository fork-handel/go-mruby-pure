import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AdwSpinner from "@/components/adw/AdwSpinner";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { createWebViewRpcEndpoint } from "@react-native-webview-rpc/native";
import * as Comlink from "comlink";
import GtkBox from "@/components/adw/GtkBox";
import GtkImage, { type IconName } from "@/components/adw/GtkImage";
import NetworkManager from "@/managers/network_manager";
import { useServerUrl } from "@/context/server";
import {
  connectApp,
  receive,
  SET_VIEW,
  type Guest,
  type Message,
} from "@/extension-system/external-iframe/channel";
import { dropContributions } from "@/extension-system/external-iframe/externalContributions";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";

/**
 * A framed app and everything said to it, native side. The channel, the sender
 * check and both halves of the conversation live here, so the integration is
 * one file.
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

export default function IframeApp({
  appId,
  name,
  url,
  view,
  icon,
  allow,
}: {
  /** Keys the channel, so anything can reach this app while it is mounted. */
  appId: string;
  name: string;
  url: string;
  accessToken?: string;
  expiresAt?: number;
  /** The app's own view, carried on the route a contributed entry points at. */
  view?: string;
  icon?: IconName;
  allow?: string;
}) {
  const serverUrl = useServerUrl();
  const [error, setError] = useState<string | null>(null);
  const wantsMedia = !!allow && /camera|microphone|display-capture/.test(allow);
  const webViewRef = useRef<WebView | null>(null);
  const guestRef = useRef<Comlink.Remote<Guest> | null>(null);

  const origin = useMemo(() => new URL(url).origin, [url]);
  const endpoint = useMemo(() => createWebViewRpcEndpoint(webViewRef), []);
  const headers = useMemo(() => {
    if (!serverUrl) return undefined;
    try {
      return NetworkManager.getClient(serverUrl).getRequestHeaders("get");
    } catch {
      return undefined;
    }
  }, [serverUrl]);

  // The library dispatches whatever arrives; this is the check it leaves out.
  const onMessage = (event: WebViewMessageEvent) => {
    let sender: string;
    try {
      sender = new URL(event.nativeEvent.url).origin;
    } catch {
      return;
    }

    if (sender !== origin) {
      console.warn("pair: refused message from", sender);
      return;
    }

    endpoint.onMessage(event);
  };

  useEffect(() => {
    const guest = Comlink.wrap<Guest>(endpoint);
    guestRef.current = guest;

    // Our half of the door, on the same endpoint: Comlink keeps requests and
    // replies apart by itself, and nothing is proxied -- the bridge
    // JSON-encodes every message, so a MessagePort could not cross it.
    Comlink.expose({ emit: (message: Message) => receive(appId, message) }, endpoint);

    // There is no theme to push: native styling is not the app's stylesheet.
    const disconnect = connectApp(appId, (message) => void guest.emit(message));

    void guest
      .hello()
      .then((hello) => console.debug("pair: paired with", hello))
      .catch(() => {});

    return () => {
      disconnect();
      dropContributions(appId);
      guestRef.current = null;
    };
  }, [endpoint, appId]);

  // A contributed entry fires at the app rather than routing, which would
  // reload the frame; arriving cold, the view comes in off the route instead.
  useEffect(() => {
    if (!view) return;
    void guestRef.current?.emit({ event: SET_VIEW, data: { view } });
  }, [view]);

  if (error) {
    return (
      <GtkBox className="flex-1 items-center justify-center gap-3 p-8">
        <GtkImage name={icon ?? "app-window"} size={40} className="" />
        <GtkLabel className="text-center">{name}</GtkLabel>
        <GtkLabel className="text-center">{error}</GtkLabel>
        <GtkButton
          accessibilityRole="button"
          onPress={() => setError(null)}
          className="px-5 py-2.5"
        >
          <GtkLabel className="">Try again</GtkLabel>
        </GtkButton>
      </GtkBox>
    );
  }

  return (
    <WebView<object>
      ref={webViewRef}
      onMessage={onMessage}
      source={{ uri: url, headers }}
      allowsInlineMediaPlayback={wantsMedia}
      mediaPlaybackRequiresUserAction={!wantsMedia}
      mediaCapturePermissionGrantType={wantsMedia ? "grant" : "deny"}
      allowsFullscreenVideo
      startInLoadingState
      renderLoading={() => (
        <GtkBox className="flex-1 items-center justify-center">
          <AdwSpinner />
        </GtkBox>
      )}
      onError={({ nativeEvent }) =>
        setError(nativeEvent.description || `${name} could not be loaded.`)
      }
      onHttpError={({ nativeEvent }) =>
        setError(`${name} returned ${nativeEvent.statusCode}.`)
      }
      style={{ flex: 1 }}
    />
  );
}
