import AdwSpinner from "@/components/adw/AdwSpinner";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";
import type { ExternalAppProps } from "@/extension-system/external-wopi/wopiApps";
import { autoSubmitForm, isPost } from "@/extension-system/external-wopi/wopiApps";
import { WebView } from "react-native-webview";

/**
 * Ported from web-app-external/src/App.vue — the OpenCloud "external app"
 * wrapper (Collabora, OnlyOffice, Microsoft 365, …). `/app/open` hands back
 * either a ready-to-load GET url or a url the WOPI parameters have to be
 * posted to; the POST case is a one-line document that submits itself, which
 * is the only shape a WebView can express on both platforms.
 */
export default function ExternalApp({ appName, resource, isLoading, opened, error }: ExternalAppProps) {
  if (isLoading) {
    return (
      <GtkBox className="size-full items-center justify-center">
        <AdwSpinner />
      </GtkBox>
    );
  }

  if (!opened?.app_url) {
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

  return (
    <WebView
      source={
        isPost(opened)
          ? { html: autoSubmitForm(opened), baseUrl: opened.app_url }
          : { uri: opened.app_url }
      }
      originWhitelist={["*"]}
      javaScriptEnabled
      domStorageEnabled
      allowsFullscreenVideo
      style={{ flex: 1 }}
    />
  );
}
