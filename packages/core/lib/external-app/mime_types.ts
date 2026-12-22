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
  /** CS3 opaque: the server's extra information about the provider, base64 within the JSON. */
  opaque?: { map?: Record<string, { decoder?: string; value?: string }> };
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

/**
 * Where the apps behind the providers publish their public config -- the
 * collaboration service puts the locations in the provider's opaque as
 * `manifests`. An app with no config of its own, Collabora, has none.
 */
export function manifestUrls(mimeTypes: MimeType[]) {
  const urls = new Set<string>();
  for (const provider of mimeTypes.flatMap((m) => m.app_providers ?? [])) {
    const value = provider.opaque?.map?.manifests?.value;
    if (!value) continue;
    try {
      const listed = JSON.parse(atob(value));
      if (Array.isArray(listed)) for (const url of listed) if (typeof url === "string") urls.add(url);
    } catch {
      // a location the server garbled is no location
    }
  }
  return [...urls];
}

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
