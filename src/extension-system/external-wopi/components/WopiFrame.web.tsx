import { useEffect, useRef } from "react";
import AdwSpinner from "@/components/adw/AdwSpinner";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";
import {DEFAULT_ALLOW} from '@/store/iframe_apps_store';
import type { ExternalAppProps } from "@/extension-system/external-wopi/wopiApps";
import { isPost } from "@/extension-system/external-wopi/wopiApps";

/**
 * Ported from web-app-external/src/App.vue — the OpenCloud "external app"
 * wrapper (Collabora, OnlyOffice, Microsoft 365, …). `/app/open` answers with
 * either a GET url that already carries `WOPISrc` and `access_token`, or a
 * url those parameters have to be posted to; the POST case needs a real form
 * targeting the frame, which is why the frame is built by hand here.
 *
 * The frame is keyed on the url it was opened with, so the periodic re-open in
 * useAppOpen mints a fresh token without reloading the editor underneath the
 * user — the WOPI host refreshes its own token over the session.
 */
let frameCount = 0;

export default function ExternalApp({ appName, resource, isLoading, opened, error }: ExternalAppProps) {
  const hostRef = useRef<HTMLElement | null>(null);
  const appUrl = opened?.app_url;
  // Not in the dependency list: a re-opened session must not rebuild the frame.
  const parameters = useRef(opened?.form_parameters);
  parameters.current = opened?.form_parameters;
  const method = useRef(opened ? isPost(opened) : false);
  method.current = opened ? isPost(opened) : false;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !appUrl) return;

    const name = `external-app-${++frameCount}`;
    const frame = document.createElement("iframe");
    frame.name = name;
    frame.title = appName ?? "External app";
    frame.allow = DEFAULT_ALLOW;
    frame.style.width = "100%";
    frame.style.height = "100%";
    frame.style.border = "0";
    host.appendChild(frame);

    let form: HTMLFormElement | undefined;
    if (method.current) {
      // The frame has to exist and be named before the form targets it.
      form = document.createElement("form");
      form.method = "post";
      form.action = appUrl;
      form.target = name;
      form.style.display = "none";
      for (const [key, value] of Object.entries(parameters.current ?? {})) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = String(value);
        form.appendChild(input);
      }
      document.body.appendChild(form);
      form.submit();
    } else {
      frame.src = appUrl;
    }

    return () => {
      form?.remove();
      frame.remove();
    };
  }, [appUrl, appName]);

  if (isLoading) {
    return (
      <GtkBox className="size-full items-center justify-center">
        <AdwSpinner />
      </GtkBox>
    );
  }

  if (!appUrl) {
    return (
      <GtkBox className="size-full items-center justify-center gap-2 p-8">
        <GtkLabel className="text-center">
          {appName ? `"${appName}" app content area` : resource.name}
        </GtkLabel>
        <GtkLabel className="text-center">
          {error ?? "Could not resolve an app URL for this file."}
        </GtkLabel>
      </GtkBox>
    );
  }

  return <GtkBox ref={hostRef as never} className="size-full" />;
}
