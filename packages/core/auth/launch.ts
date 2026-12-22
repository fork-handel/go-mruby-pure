import {Linking} from 'react-native';

import {fetchAppEntryData} from '@plaatfm/core/commands/remote/entry';
import {Launch} from '@plaatfm/core/constants';
import {getActiveServerUrl, getServerCredentials} from '@plaatfm/core/utils/credentials';
import {signInFromLaunchArgs} from '@plaatfm/core/auth/e2e_sign_in';
import {logError} from '@plaatfm/core/utils/log';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';

import type {DeepLinkWithData, LaunchProps} from '@plaatfm/core/types/launch';

export type ExpoRouterLaunchResult = {
    route: string;
    params?: Record<string, string | undefined>;
};

export type {DeepLinkWithData, LaunchProps};

const DEFAULT_ROUTE: ExpoRouterLaunchResult = {
    route: '/(logged_out)',
};

/**
 * App routes that can be opened by URL. mattermost-mobile's `parseDeepLink`
 * only recognises its own deep link patterns and marks everything else
 * invalid; the same idea, with this app's routes.
 */
const DEEP_LINK_ROUTES = [/^\/f\//, /^\/o\//, /^\/s\//, /^\/webfinger(\/|$)/];

/** Routes that render signed out (`/o`, `/s`, `/webfinger` root). */
const ANONYMOUS_ROUTES = [/^\/o\//, /^\/s\//, /^\/webfinger$/];

/**
 * Ported from mattermost-mobile's `parseDeepLink` (`app/utils/deep_link`),
 * reduced to the routes this app has. Universal links (`https://host/f/abc`)
 * use their pathname directly; app-scheme links (`opencloud://f/abc`) put the
 * first segment in the host, so it is re-joined.
 */
export function parseDeepLink(deepLinkUrl: string): DeepLinkWithData {
    try {
        const parsed = new URL(deepLinkUrl);
        let pathname = parsed.pathname;
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:' && parsed.host) {
            pathname = `/${parsed.host}${pathname}`;
        }
        pathname = pathname.replace(/\/+$/, '') || '/';
        if (!DEEP_LINK_ROUTES.some((pattern) => pattern.test(pathname))) {
            return {type: 'invalid', url: deepLinkUrl};
        }
        const params: Record<string, string> = {};
        parsed.searchParams.forEach((value, key) => {
            params[key] = value;
        });
        return {
            type: 'route',
            url: deepLinkUrl,
            data: {pathname, params, fullPath: `${pathname}${parsed.search}`},
        };
    } catch {
        return {type: 'invalid', url: deepLinkUrl};
    }
}

/** Mattermost's `getLaunchPropsFromDeepLink`: turn a URL into launch props. */
export function getLaunchPropsFromDeepLink(deepLinkUrl: string, coldStart = false): LaunchProps {
    const parsed = parseDeepLink(deepLinkUrl);
    const launchProps: LaunchProps = {
        launchType: Launch.DeepLink,
        coldStart,
        extra: parsed,
    };
    if (parsed.type === 'invalid') {
        launchProps.launchError = true;
    }
    return launchProps;
}

function isAnonymousRoute(pathname: string) {
    return ANONYMOUS_ROUTES.some((pattern) => pattern.test(pathname));
}

/**
 * Ported from mattermost-mobile's `determineAuthenticatedRoute`. Mattermost
 * switches to the last viewed channel/thread here; this app's home is the
 * files shell, so it seeds the entry data and lets a deep link destination win.
 */
async function determineAuthenticatedRoute(props: LaunchProps): Promise<ExpoRouterLaunchResult> {
    switch (props.launchType) {
        case Launch.DeepLink:
        case Launch.Notification:
        case Launch.Normal:
            if (props.launchType !== Launch.Normal || props.coldStart) {
                fetchAppEntryData(props.serverUrl!);
            }
            break;
    }

    const extra = props.extra as DeepLinkWithData | undefined;
    if (props.launchType === Launch.DeepLink && extra?.type === 'route' && extra.data) {
        return {route: extra.data.pathname, params: extra.data.params};
    }

    return {route: '/(logged_in)/(home)'};
}

/**
 * Ported from mattermost-mobile's `determineRouteFromLaunchProps`. A server
 * with credentials goes into the authenticated tree; otherwise the launch
 * props are carried into the login stack, including a deep link target so it
 * can be followed after sign-in.
 */
export async function determineRouteFromLaunchProps(props: LaunchProps): Promise<ExpoRouterLaunchResult> {
    if (props.serverUrl) {
        const credentials = await getServerCredentials(props.serverUrl);
        if (credentials) {
            return determineAuthenticatedRoute(props);
        }
    }

    const extra = props.extra as DeepLinkWithData | undefined;
    if (extra?.type === 'route' && extra.data) {
        // Public link and webfinger-root routes render signed out.
        if (isAnonymousRoute(extra.data.pathname)) {
            return {route: extra.data.pathname, params: extra.data.params};
        }
        return {route: '/(logged_out)', params: {redirectUrl: extra.data.fullPath}};
    }

    return {route: '/(logged_out)'};
}

/**
 * Ported from mattermost-mobile's `determineRoute`: resolve where the launch
 * came from to a server, then route. Push notifications have no counterpart
 * in this app, so the default case covers them.
 */
const determineRoute = async (props: LaunchProps): Promise<ExpoRouterLaunchResult> => {
    let serverUrl: string | undefined;
    switch (props.launchType) {
        case Launch.DeepLink: {
            serverUrl = await getActiveServerUrl();
            props.serverUrl = serverUrl || undefined;
            break;
        }
        default:
            serverUrl = await getActiveServerUrl();
            break;
    }

    if (props.launchError && !serverUrl) {
        serverUrl = await getActiveServerUrl();
    }

    return determineRouteFromLaunchProps({...props, serverUrl: serverUrl || undefined});
};

async function determineRouteFromDeeplink(deepLinkUrl: string): Promise<ExpoRouterLaunchResult> {
    const props = getLaunchPropsFromDeepLink(deepLinkUrl, true);
    return determineRoute(props);
}

/**
 * Initial route resolver, ported from mattermost-mobile's
 * `app/init/launch.ts` (`determineInitialExpoRoute`): a deep link wins over
 * the normal launch.
 */
export async function determineInitialExpoRoute(): Promise<ExpoRouterLaunchResult> {
    try {
        await signInFromLaunchArgs();
        const deepLinkUrl = await Linking.getInitialURL();
        if (deepLinkUrl) {
            return determineRouteFromDeeplink(deepLinkUrl);
        }
        return determineRoute({launchType: Launch.Normal, coldStart: true});
    } catch (error) {
        logError('determineInitialExpoRoute failed', getFullErrorMessage(error));
        return DEFAULT_ROUTE;
    }
}
