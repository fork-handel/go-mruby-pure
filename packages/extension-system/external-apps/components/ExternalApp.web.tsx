import { useEffect, useRef } from "react";
import * as Comlink from "comlink";
import {DEFAULT_ALLOW} from '@plaatfm/extension-system/external-apps/regularApps_store';
import GtkBox from "@plaatfm/ui/GtkBox";
import type { IconName } from "@plaatfm/ui/GtkImage";
import {
  connectApp,
  DEFINE_THEME,
  receive,
  SET_VIEW,
  type Guest,
  type Message,
} from "@plaatfm/extension-system/external-apps/channel";
import { dropContributions } from "@plaatfm/extension-system/external-apps/externalContributions";

/**
 * A regular app and everything said to it. The channel, the pairing and both
 * halves of the conversation live here, so the whole integration is one file.
 */

const PAIR_READY = "plaat.pair/ready";
const PAIR_ACCEPT = "plaat.pair/accept";

/**
 * The same prefix the app's half uses, so one devtools filter of "plaat" shows
 * the whole protocol in order. Never the token itself -- only whether one
 * arrived and when it expires.
 */
const log = (...args: unknown[]) => console.debug("[plaat host]", ...args);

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
  sheet ??= fetch("/theme.css", { cache: "no-cache" })
    .then((response) => (response.ok ? response.text() : ""))
    .catch(() => "");

  return sheet;
}

/** What the host answers: the app sends, this registers it. */
export default function ExternalApp({
  appId,
  name,
  url,
  accessToken,
  expiresAt,
  view,
  allow = DEFAULT_ALLOW,
}: {
  /** Keys the channel, so anything can reach this app while it is mounted. */
  appId: string;
  name: string;
  url: string;
  accessToken?: string;
  expiresAt?: number;
  /** The app's own view, carried on the route a contributed entry points at. */
  view?: string;
  allow?: string;
  icon?: IconName;
}) {
  const hostRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const disconnect = useRef<(() => void) | null>(null);
  const guestRef = useRef<Comlink.Remote<Guest> | null>(null);
  // The frame is built from the url the app was opened with, so a refreshed
  // token does not reload it: the app holds the token and the new one is
  // posted into the live frame instead.
  const openedWith = useRef(url);
  // A token that arrived before the frame committed its first document. Until
  // then the content window is about:blank, whose origin is opaque and matches
  // no target: posting there throws and the token is lost, so it waits for the
  // frame's load instead.
  const pendingToken = useRef<{ accessToken: string; expiresAt?: number } | null>(null);
  const sendToken = useRef<() => void>(() => {});

  useEffect(() => {
    const element = hostRef.current;
    if (!element) return;
    const origin = new URL(openedWith.current).origin;

    const frame = document.createElement("iframe");
    frame.title = name;
    frame.src = openedWith.current;
    frame.allow = allow;
    frame.style.width = "100%";
    frame.style.height = "100%";
    frame.style.border = "0";
    // Until the app's own document paints, the frame is white. The surface
    // colour here is what it shows instead, and it follows the theme.
    frame.style.backgroundColor = "var(--color-background)";
    element.appendChild(frame);
    frameRef.current = frame;

    // Until the frame has loaded its src, contentWindow is about:blank, whose
    // origin is OURS -- so posting to the app's origin throws rather than
    // being ignored. That is what `pendingToken` is for: hold it, and let the
    // load handler flush it.
    let loaded = false;

    sendToken.current = () => {
      const token = pendingToken.current;
      if (!token || !loaded || !frame.contentWindow) return;

      frame.contentWindow.postMessage(
        { type: "opencloud:app-token", accessToken: token.accessToken, accessTokenTtl: token.expiresAt },
        origin,
      );
      log("token: posted to", origin, { expiresAt: token.expiresAt });
      pendingToken.current = null;
    };

    // Also every in-frame navigation: the new document has its own listener.
    frame.addEventListener("load", () => {
      loaded = true;
      log("frame: loaded", frame.contentWindow ? "" : "(no content window)");
      sendToken.current();
    });

    log("frame: created", { name, origin, src: openedWith.current });

    // The app announces itself once its listener is up and we answer with one
    // end of a private channel, addressed to the origin it was opened with --
    // never "*", which would offer the port to whatever it navigated to.
    // `event.source` is also the nested-frame check: a frame inside the app
    // has its own window as source, not the one we created.
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow) return;
      if (event.data?.kind !== PAIR_READY) return;
      if (event.origin !== origin) {
        console.warn("[plaat host] pair: ready from", event.origin, "but the frame was opened at", origin);
        return;
      }

      log("pair: ready from", event.origin, event.data);

      const channel = new MessageChannel();
      frame.contentWindow?.postMessage({ kind: PAIR_ACCEPT }, origin, [channel.port2]);

      // One channel per frame; a second announcement means it reloaded, and a
      // remount is what gives it a fresh pairing.
      window.removeEventListener("message", onMessage);
      channel.port1.start();

      log("pair: accept sent, port transferred");

      const guest = Comlink.wrap<Guest>(channel.port1);
      guestRef.current = guest;

      // Our half of the door, on the same port Comlink wrapped: it keeps
      // requests and replies apart itself, so one port carries both ways.
      Comlink.expose({ emit: (message: Message) => receive(appId, message) }, channel.port1);

      disconnect.current = connectApp(appId, (message) => void guest.emit(message));

      void collectTheme()
        .then((css) => {
          log("theme: sending", css.length, "bytes of css");
          return guest.emit({ event: DEFINE_THEME, data: css });
        })
        .then(async () => log("pair: paired with", await guest.hello()))
        .catch((error) => console.warn("[plaat host] pair: handshake failed", error));
    };

    window.addEventListener("message", onMessage);

    return () => {
      window.removeEventListener("message", onMessage);
      disconnect.current?.();
      disconnect.current = null;
      dropContributions(appId);
      guestRef.current = null;
      frame.remove();
      frameRef.current = null;
    };
  }, [name, allow, appId]);

  // A contributed sidebar entry is a route, so the press lands here as a view
  // change rather than going straight from the sidebar to the app.
  useEffect(() => {
    if (!view) return;
    log("navigate:", view, guestRef.current ? "" : "(no guest yet)");
    void guestRef.current?.emit({ event: SET_VIEW, data: { view } });
  }, [view]);

  useEffect(() => {
    if (!accessToken) return;
    pendingToken.current = { accessToken, expiresAt };
    log("token: queued", { expiresAt });
    sendToken.current();
  }, [accessToken, expiresAt]);

  return <GtkBox ref={hostRef as never} className="size-full" />;
}
