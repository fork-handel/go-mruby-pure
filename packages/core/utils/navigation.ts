import {router} from 'expo-router';

import {DIALOG, DIALOG_ROUTES, HOME, HOME_TAB_SCREENS, UNAUTHENTICATED_SCREENS} from '@plaatfm/core/constants/screens';
import {NavigationStore} from '@plaatfm/core/store/navigation_store';
import {logError} from '@plaatfm/core/utils/log';
import {toUrlDriveAlias} from '@plaatfm/core/utils/drive_alias';
import {isMediaResource} from '@plaatfm/core/utils/media';
import {parentPath} from '@plaatfm/core/utils/path';
import {propsToParams} from '@plaatfm/core/utils/route_params';

import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {AvailableScreens} from '@plaatfm/core/types/screens/navigation';

/**
 * Navigation adapter, ported from mattermost-mobile's
 * `app/screens/navigation.ts`.
 *
 * The contract is the same: one place that resolves a screen id to a route,
 * wraps expo-router, encodes params, decides push vs replace, and reports
 * whether navigation was actually issued. Call sites pass ids from
 * `@plaatfm/core/constants/screens`, never paths.
 */

export function updateParams(props: Record<string, any>) {
    if (router) {
        router.setParams(propsToParams(props));
    }
}

/**
 * Move to an arbitrary product-owned route. Extension routes are mounted at
 * runtime (`packages/extension-system/routerContext.js`) so they are not in the
 * registry above; the feature that owns the route builds its path and calls
 * this. Like `navigateToScreen`, params are JSON-encoded for
 * `usePropsFromParams`, and it is one of the few places `router` is touched
 * (specs/11 N2).
 */
export function navigateToPath(pathname: string, params?: Record<string, unknown>, reset = false): boolean {
    try {
        if (router) {
            const encoded = propsToParams(params);
            if (reset) {
                router.replace({pathname, params: encoded} as never);
            } else {
                router.push({pathname, params: encoded} as never);
            }
            return true;
        }
        logError('navigateToPath: no router available');
    } catch (e) {
        logError('navigateToPath: Expo Router navigation failed', e);
    }
    return false;
}

// Helper to build Expo Router path from screen constant
export function getExpoRouterPath(screen: AvailableScreens, _props?: any): string | undefined {
    if (UNAUTHENTICATED_SCREENS.has(screen)) {
        return `/(logged_out)/${screen}`;
    }
    if (HOME_TAB_SCREENS.has(screen)) {
        return `/(logged_in)/(home)/${screen}`;
    }
    if (screen === HOME) {
        return '/(logged_in)/(home)';
    }
    if (screen === DIALOG) {
        return '/(logged_in)/(dialog)';
    }
    if (DIALOG_ROUTES.has(screen)) {
        return `/(logged_in)/(dialog)/${screen}`;
    }
    return `/(logged_in)/${screen}`;
}

/**
 * Returns true only when navigation was actually issued, so a caller that
 * reserves state for the destination knows the screen will mount.
 */
export function navigateToScreen(screen: AvailableScreens, props?: Record<string, unknown>, reset = false): boolean {
    try {
        if (router) {
            const route = getExpoRouterPath(screen, props);
            if (route) {
                const params = propsToParams(props);
                if (reset) {
                    router.replace({pathname: route, params} as never);
                } else {
                    router.push({pathname: route, params} as never);
                }
                return true;
            }
            logError('navigateToScreen: no Expo Router path for screen', screen);
        }
    } catch (e) {
        logError('navigateToScreen: Expo Router navigation failed', e);
    }
    return false;
}

export function navigateToScreenWithBaseRoute(
    baseRoute: string,
    screen: AvailableScreens,
    props?: Record<string, unknown>,
    reset = false,
) {
    try {
        const pathname = `${baseRoute}/${screen}`;
        const params = propsToParams(props);
        if (reset) {
            router.replace({pathname, params} as never);
        } else {
            router.push({pathname, params} as never);
        }
    } catch (e) {
        logError('navigateToScreenWithBaseRoute: Expo Router navigation failed', e);
    }
}

export async function navigateBack() {
    if (router && router.canGoBack()) {
        router.back();
        await new Promise((resolve) => setTimeout(resolve, 250));
    }
}

export async function dismissToStackRoot() {
    if (router && router.canDismiss()) {
        router.dismissAll();
        await new Promise((resolve) => setTimeout(resolve, 250));
    }
}

export async function navigateToRoot() {
    if (router) {
        router.dismissTo(getExpoRouterPath(HOME)! as never);

        if (router.canDismiss()) {
            router.dismissAll();
        }

        await new Promise((resolve) => setTimeout(resolve, 250));
    }
}

export async function dismissAllRoutesAndPopToScreen(screenId: AvailableScreens, passProps = {}) {
    try {
        if (!router) {
            return;
        }
        const route = getExpoRouterPath(screenId);
        if (!route) {
            return;
        }

        if (NavigationStore.isScreenInStack(screenId)) {
            // dismissTo only resolves divergence at the outermost navigator
            // level it finds. With our nesting (root Stack -> (logged_in)
            // Stack), one call only peels outer routes. A second call then
            // operates on the inner stack and pops down to the target.
            router.dismissTo(route as never);
            router.dismissTo(route as never);
            router.setParams(propsToParams(passProps));
            await new Promise((resolve) => setTimeout(resolve, 250));
        } else {
            // Screen not in stack - reset to root then push target
            await navigateToRoot();
            navigateToScreen(screenId, passProps);
        }
    } catch (e) {
        logError('dismissAllRoutesAndPopToScreen: Expo Router navigation failed', e);
    }
}

// High-level helpers (specs/11 §10). Call sites use these names; the path
// strings stay here instead of in components, and every helper ends in
// navigateToScreen/navigateToPath, never in `router` itself.

/** The account settings route owned by the user-settings extension. */
export function navigateToAccount() {
    navigateToPath('/account');
}

/** The app root, whose index redirects to the launch route. */
export function navigateToAppRoot() {
    navigateToPath('/');
}

/** A space's file list at `path` (`path` starts with "/" or is empty). */
export function navigateToSpace(driveAlias: string | undefined, path = '', reset = false) {
    if (!driveAlias) {
        return;
    }
    navigateToPath(`/files/spaces/${toUrlDriveAlias(driveAlias)}${path}`.replace(/\/+$/, ''), undefined, reset);
}

export function navigateToSpacesOverview() {
    navigateToPath('/files/spaces/projects');
}

export function navigateToTrash(driveAlias?: string) {
    navigateToPath(`/files/trash${driveAlias ? `/${toUrlDriveAlias(driveAlias)}` : ''}`);
}

export function navigateToShares(view: string) {
    navigateToPath(`/files/shares/${view}`);
}

/** Files-app search (the extension route at /files/search/list). */
export function navigateToFilesSearch(term: string) {
    navigateToPath('/files/search/list', {term});
}

/** App-level search, optionally on a result page. */
export function navigateToSearch(term: string, page = 1) {
    navigateToPath(page > 1 ? `/search/list/${page}` : '/search/list', {q: term});
}

/** Public / OCM link browsing (`kind` is the route segment: "s" or "o"). */
export function navigateToPublicLink(kind: 's' | 'o', token: string, target = '') {
    navigateToPath(`/${kind}/${token}${target}`.replace(/\/+$/, ''));
}

export function navigateToFileLink(token: string, target = '') {
    navigateToPath(`/files/link/${token}${target}`.replace(/\/+$/, ''));
}

/** The read-only viewer: tokens issued for it are read (or secure-view) tokens. */
export function previewHref(driveAlias: string, path: string) {
    return `/preview/${toUrlDriveAlias(driveAlias)}${path}`;
}

export function navigateToPreview(driveAlias: string, path: string) {
    navigateToPath(previewHref(driveAlias, path));
}

/**
 * The editor: `/f/<fileId>`, whose external apps are launched with a write token. The drive and path
 * ride along as hints so the route does not have to look the file up again.
 */
export function navigateToEditor(driveAlias: string, resource: Pick<Resource, 'id' | 'path'>, reset = false) {
    navigateToPath(`/f/${encodeURIComponent(resource.id)}`, {drive: driveAlias, path: resource.path}, reset);
}

/**
 * Where a file opens by default, decided in one place: pictures, video and audio in the read-only
 * preview, everything else in the editor.
 */
export function navigateToFile(driveAlias: string, resource: Pick<Resource, 'id' | 'path' | 'type' | 'mime'>, reset = false) {
    if (isMediaResource(resource)) {
        navigateToPath(previewHref(driveAlias, resource.path), undefined, reset);
    } else {
        navigateToEditor(driveAlias, resource, reset);
    }
}

export function navigateToTextEditor(driveAlias: string, path: string) {
    navigateToPath(`/text-editor/${toUrlDriveAlias(driveAlias)}${path}`.replace(/\/+$/, ''));
}

/** A default app is registered at runtime, so its route name is dynamic. */
export function navigateToExtensionApp(routeName: string, driveAlias: string, path: string) {
    navigateToPath(`/${routeName}/${toUrlDriveAlias(driveAlias)}${path}`.replace(/\/{2,}/g, '/'));
}

/** The file list that owns `path` in a drive, or undefined without a drive. */
export function folderHref(driveAlias: string | undefined, path: string) {
    if (!driveAlias) {
        return undefined;
    }
    return `/files/spaces/${toUrlDriveAlias(driveAlias)}${parentPath(path)}`.replace(/\/+$/, '');
}

/** Leave an editor: back to its folder (replace) or back in history. */
export function closeEditor(driveAlias: string | undefined, path: string) {
    const target = folderHref(driveAlias, path);
    if (target) {
        navigateToPath(target, undefined, true);
    } else {
        void navigateBack();
    }
}

/** Close a viewer/editor shell view: guarded close, href replace, or back. */
export function closeAppView(onClose?: () => void, closeHref?: string) {
    if (onClose) {
        onClose();
    } else if (closeHref) {
        navigateToPath(closeHref, undefined, true);
    } else {
        void navigateBack();
    }
}

/** Cancel a flow back to `cancelUrl`, or back in history when there is none. */
export function navigateToCancel(cancelUrl?: string) {
    if (cancelUrl) {
        navigateToPath(cancelUrl);
    } else {
        void navigateBack();
    }
}
