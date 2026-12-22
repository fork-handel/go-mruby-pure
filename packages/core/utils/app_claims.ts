import {appNames, mimeTypesForApp, type MimeType} from '@plaatfm/core/lib/external-app/mime_types';

import type {ApplicationFileExtension, ApplicationInformation} from '@plaatfm/extension-system/types';

/** The file types each app claims, which is what routes a file to an app. */
export const OFFICE_APP_ID = 'office';

export const owned = (appId: string, claim: ApplicationFileExtension): ApplicationFileExtension => ({
    ...claim,
    app: appId,
    hasPriority: claim.hasPriority || false,
    secureView: claim.secureView || false,
});

/** The claims a server's regular apps declare in their manifests. */
export function manifestClaims(appInfos: Record<string, {appInfo: ApplicationInformation}>) {
    return Object.entries(appInfos).flatMap(([id, {appInfo}]) => (appInfo.extensions ?? []).map((claim) => owned(id, claim)));
}

/** The claims `/app/list` reports, as the office app's own. */
export function officeClaims(mimeTypes: MimeType[]) {
    const claims: ApplicationFileExtension[] = [];
    for (const appName of appNames(mimeTypes)) {
        for (const mimeType of mimeTypesForApp(mimeTypes, appName)) {
            const provider = mimeType.app_providers.find((p) => p.name === appName)!;
            claims.push(
                owned(OFFICE_APP_ID, {
                    extension: mimeType.ext,
                    label: () => provider.name,
                    icon: provider.icon,
                    name: provider.name,
                    mimeType: mimeType.mime_type,
                    secureView: provider.secure_view,
                    // Every external preview opens in the one preview route.
                    routeName: 'preview',
                    hasPriority: mimeType.default_application === provider.name,
                    ...(mimeType.allow_creation && {
                        newFileMenu: {menuTitle: () => mimeType.name ?? mimeType.ext ?? appName},
                    }),
                }),
            );
        }
    }
    return claims;
}
