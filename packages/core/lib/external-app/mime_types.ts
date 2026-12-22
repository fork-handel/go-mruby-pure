/**
 * Ported from web-pkg/src/services/appProvider -- the app provider's
 * `/app/list`, which is how the server tells the client which external
 * editors (Collabora, OnlyOffice, M365) exist and what they can open.
 *
 * Vue validates the response with zod; this port has no zod, so the shape is
 * a plain type and missing fields are handled where they are read.
 */
export type AppProvider = {
  icon: string;
  name: string;
  secure_view?: boolean;
  /** Set when this provider can create a file of this type from a template. */
  target_ext?: string;
};

export type MimeType = {
  allow_creation?: boolean;
  app_providers: AppProvider[];
  default_application?: string;
  description?: string;
  ext?: string;
  mime_type: string;
  name?: string;
};

/** `AppProviderService.appNames`. */
export function appNames(mimeTypes: MimeType[]) {
  return [...new Set(mimeTypes.flatMap((m) => m.app_providers?.map((p) => p.name) ?? []))];
}

/** `AppProviderService.getMimeTypesByAppName`. */
export function mimeTypesForApp(mimeTypes: MimeType[], appName: string) {
  return mimeTypes.filter((m) => m.app_providers?.some((p) => p.name === appName));
}

/** `AppProviderService.templateMimeTypes` -- the types "create from template" offers. */
export function templateMimeTypes(mimeTypes: MimeType[]) {
  return mimeTypes.filter((m) => m.app_providers?.some((p) => !!p.target_ext));
}
