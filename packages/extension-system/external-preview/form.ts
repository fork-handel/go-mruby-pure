import type { OpenedExternalPreview } from "@plaatfm/extension-system/external-preview/api/openExternalPreview";
import type {Resource} from "@plaatfm/extension-system/types";

export type ExternalPreviewProps = {
  appName?: string;
  resource: Resource;
  isLoading: boolean;
  /** `/app/open`'s answer; absent until it resolves, or when it failed. */
  opened?: OpenedExternalPreview;
  error?: string | null;
};

export const isPost = (opened: OpenedExternalPreview) =>
  (opened.method ?? "GET").toUpperCase() === "POST";

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/**
 * The POST case as a self-submitting document, for the native WebView — the
 * web build posts a real form into the frame instead.
 */
export function autoSubmitForm(opened: OpenedExternalPreview) {
  const inputs = Object.entries(opened.form_parameters ?? {})
    .map(([name, value]) => `<input type="hidden" name="${escape(name)}" value="${escape(String(value))}">`)
    .join("");
  return `<!doctype html><html><body style="margin:0">
<form id="f" method="post" action="${escape(opened.app_url)}">${inputs}</form>
<script>document.getElementById("f").submit()</script>
</body></html>`;
}
