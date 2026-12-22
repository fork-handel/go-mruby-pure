import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {Screens} from '@plaatfm/core/constants';
import {defaultAppFor} from '@plaatfm/core/utils/file_claims';
import type {ApplicationFileExtension} from '@plaatfm/extension-system/types';
import {navigateToExtensionApp, navigateToFile, navigateToScreen} from '@plaatfm/core/utils/navigation';
import {openShortcut} from '@plaatfm/core/commands/remote/file';

/**
 * The action menu is a route (see app/actions.tsx) so it gets expo-router's
 * formSheet presentation — real detents and drag-to-dismiss on iOS, a
 * back-dismissable screen on Android, an overlay on web.
 *
 * Only ids travel in the params; the route reads the resources back out of the
 * query cache, so nothing large or non-serialisable goes through the URL.
 */
export function openActions(driveId: string, path: string, ids: string[]) {
    navigateToScreen(Screens.ACTIONS, {driveId, path, ids: ids.join(',')});
}

/**
 * useFileActions.ts's `triggerDefaultAction`: opening a resource opens the app
 * that claims it — the preview for media, the text editor for text, the PDF
 * or EPUB viewer — rather than a context menu. Folders navigate; anything no
 * app claims falls to the caller, which runs the action registered at
 * `global.files.default-action-fallback` (Vue's `fallback-to-download`).
 *
 * Returns false when nothing claimed the resource, so the caller can decide
 * what its own fallback is.
 */
export function openDefaultApp(
    serverUrl: string,
    claims: ApplicationFileExtension[],
    resource: Resource,
    driveAlias: string | undefined,
    driveId?: string,
) {
    // A .url file opens its target, ahead of any app claim on the extension
    // (web's hasPriority primary action in getAllOpenWithActions).
    if (driveId && resource.type === 'file' && resource.name.toLowerCase().endsWith('.url')) {
        void openShortcut(serverUrl, driveId, resource.path);
        return true;
    }
    const claim = defaultAppFor(claims, resource);
    if (!claim?.routeName || !driveAlias) return false;
    // Extension routes are product-owned and dynamic (routeName is registered at
    // runtime), so this feature builds its own link; the core adapter only knows
    // the app-owned registry.
    // `preview` is the shell every built-in app and the WOPI apps claim; which of its two screens opens
    // (read-only preview or editor) is navigateToFile's call. Any other route name is an app's own screen.
    if (claim.routeName === 'preview') navigateToFile(driveAlias, resource);
    else navigateToExtensionApp(claim.routeName, driveAlias, resource.path);
    return true;
}
