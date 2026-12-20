import { useEffect, useState, type ReactNode } from "react";
import { useServerUrl } from "@/context/server";
import { loadIframeApps } from "@/extension-system/external-iframe/loadIframeApps";
import { loadExtensions } from "@/extension-system/loadExtensions";

/**
 * Loads every extension -- the ones compiled in, then the iframe apps the
 * server offers -- and renders nothing until they are all in. The office
 * app's WOPI providers load from its own `initialize`, as any app's late
 * claims do.
 * The server ones need the session, so they wait for one; signed out there is
 * nothing to fetch and only the compiled-in extensions exist.
 */
export default function ExtensionProvider({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const serverUrl = useServerUrl();
  // Not the token itself: it rotates every few minutes, and reloading on that
  // tore the whole app down -- losing video playback, scroll, every bit of
  // screen state -- for a credential change no extension cares about.
  const signedIn = !!serverUrl;
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const dispose = loadExtensions();
    if (!signedIn) {
      setLoaded(true);
      return dispose;
    }

    let live = true;
    void loadIframeApps().then(() => {
      if (live) setLoaded(true);
    });

    return () => {
      live = false;
      setLoaded(false);
      dispose();
    };
  }, [signedIn]);

  return <>{loaded ? children : fallback}</>;
}
