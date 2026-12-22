import {INTERNAL_APPS} from '@/extensions/index';
import {owned} from '@plaatfm/core/utils/app_claims';
import {registerInternalClaims} from '@plaatfm/core/queries/servers/apps';

import type {AppManifest} from '@plaatfm/extension-system/internal/app';
import type {ApplicationFileExtension} from '@plaatfm/extension-system/types';

/** The `.vault` folder claim (icon mapping only, no routeName) the former rclone-crypt package carried. */
const RCLONE_CRYPT_CLAIMS: ApplicationFileExtension[] = [
    {app: 'rclone-crypt', extension: 'vault', type: 'folder', icon: 'resource-type-vault', iconFillType: 'fill'},
];

let manifests: Record<string, AppManifest> | undefined;

/** Each internal app's manifest, from its `setup()` run once. Config is only ever the empty one. */
export function internalManifests() {
    manifests ??= Object.fromEntries(
        Object.entries(INTERNAL_APPS).map(([id, app]) => [id, app.setup({applicationConfig: {}})]),
    );
    return manifests;
}

/** The claims declared in code: every internal app's, and the vault folder's. */
export function internalClaims() {
    return [
        ...Object.entries(internalManifests()).flatMap(([id, manifest]) =>
            (manifest.appInfo.extensions ?? []).map((claim) => owned(id, claim)),
        ),
        ...RCLONE_CRYPT_CLAIMS,
    ];
}

/** Core's `fileClaims` reads the in-code claims through this; the provider is lazy, so registering costs nothing until it is asked. */
registerInternalClaims(internalClaims);
