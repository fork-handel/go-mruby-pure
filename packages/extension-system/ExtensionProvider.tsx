import { useEffect, useState, type ReactNode } from "react";
import { useServerUrl } from "@/context/server";

/**
 * Boots extensions and renders nothing until they are in. Loading is
 * the application's job: the app passes its own loaders in (`loadInternal`
 * iterates its configuration directory, `loadExternalApps` fetches the
 * server's external apps) — this package only provides the mechanism
 * (the loaders themselves, in external-apps/) and the gate.
 *
 * The server ones need the session, so they wait for one; signed out there is
 * nothing to fetch and only the compiled-in extensions exist.
 */
export default function ExtensionProvider({
  children,
  fallback = null,
  loadInternal,
  loadExternalApps,
}: {
  children: ReactNode;
  fallback?: ReactNode;
  loadInternal: () => (() => void) | void;
  loadExternalApps: () => Promise<unknown>;
}) {
  const serverUrl = useServerUrl();
  // Not the token itself: it rotates every few minutes, and reloading on that
  // tore the whole app down -- losing video playback, scroll, every bit of
  // screen state -- for a credential change no extension cares about.
  const signedIn = !!serverUrl;
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const dispose = loadInternal();
    if (!signedIn) {
      setLoaded(true);
      return typeof dispose === "function" ? dispose : undefined;
    }

    let live = true;
    void loadExternalApps().then(() => {
      if (live) setLoaded(true);
    });

    return () => {
      live = false;
      setLoaded(false);
      if (typeof dispose === "function") dispose();
    };
  }, [signedIn]);

  return <>{loaded ? children : fallback}</>;
}
