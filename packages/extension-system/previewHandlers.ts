import type { ComponentType } from "react";
import type { PreviewViewProps } from "@plaatfm/extension-system";

/**
 * The preview handler registry: app id -> the component the preview
 * shell mounts for a file whose claim resolved to that app.
 *
 * Handlers self-register through their manifest (`previewHandler` in
 * AppManifest, wired up by the app's loader) — the shell never switches on app
 * ids, it only asks for the component the claim resolved to. Resolution
 * itself (mime type / extension / priority / secure-view) is the claim
 * machinery in the apps store; this registry is just the component
 * half of a claim.
 */
const handlers = new Map<string, ComponentType<PreviewViewProps>>();

export function registerPreviewHandler(appId: string, component: ComponentType<PreviewViewProps>) {
  handlers.set(appId, component);
}

export function getPreviewHandler(appId: string): ComponentType<PreviewViewProps> | undefined {
  return handlers.get(appId);
}
