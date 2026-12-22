import {extensionOf} from '@plaatfm/core/utils/file_extension';

import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {ApplicationFileExtension} from '@plaatfm/extension-system/types';

/**
 * useFileActions.ts's editorActions `isVisible`, claim by claim. Extension
 * matching wins over mime matching (Vue tests `resource.extension &&
 * fileExtension.extension` first), and a bare mime type ("image") matches any
 * subtype.
 */
function claims(claim: ApplicationFileExtension, resource: Resource) {
    const extension = extensionOf(resource.name);
    if (extension && claim.extension) {
        if (extension !== claim.extension.toLowerCase()) return false;
    } else if (resource.mime && claim.mimeType) {
        const mime = resource.mime.toLowerCase();
        const claimed = claim.mimeType.toLowerCase();
        if (mime !== claimed && mime.split('/')[0] !== claimed) return false;
    } else {
        return false;
    }

    // DavPermission.SecureView — canDownload() in web-client is "no X letter".
    if (resource.permissions.includes('X') && !claim.secureView) return false;

    if (claim.canOpen && !claim.canOpen(resource)) return false;

    // The office editors fetch the file server-side, so they cannot open a
    // vault-protected one.
    if (resource.isInVault && claim.app === 'office') return false;

    // A claim may exist purely for icon mapping or a + New entry (rclone-crypt's
    // `.vault` folder claim has no route); without a route there is nothing to open.
    return !!claim.routeName;
}

/**
 * `getAllOpenWithActions`: every claim that can open this resource, the
 * `hasPriority` ones first. Empty for folders and for anything unclaimed.
 */
export function openWithClaims(all: ApplicationFileExtension[], resource: Resource) {
    return all
        .filter((claim) => (claim.type ?? 'file') === resource.type && claims(claim, resource))
        .sort((a, b) => Number(b.hasPriority) - Number(a.hasPriority));
}

/** `getDefaultAction`: the first of those, or undefined. */
export function defaultAppFor(all: ApplicationFileExtension[], resource: Resource) {
    return openWithClaims(all, resource)[0];
}

/** `useFileActionsCreateNewFile.ts:43` — the claims + New can create. */
export function creatableClaims(all: ApplicationFileExtension[]): ApplicationFileExtension[] {
    const byExtension = new Map<string, ApplicationFileExtension>();
    for (const claim of all) {
        if (!claim.newFileMenu || !claim.extension) continue;
        const existing = byExtension.get(claim.extension);
        if (!existing || claim.hasPriority) byExtension.set(claim.extension, claim);
    }
    return [...byExtension.values()];
}

/** The claim whose icon the file list should use for `resource`, if any. */
export function iconClaimFor(all: ApplicationFileExtension[], resource: Resource) {
    return all.find(
        (claim) =>
            (claim.type ?? 'file') === resource.type &&
            !!claim.icon &&
            (claim.extension
                ? claim.extension.toLowerCase() === extensionOf(resource.name)
                : !!claim.mimeType && claim.mimeType.toLowerCase() === resource.mime?.toLowerCase()),
    );
}
