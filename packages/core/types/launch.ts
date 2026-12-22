import type {LaunchType} from '@plaatfm/core/constants/launch';

/** The part of a deep link this app can act on: where to go and with what. */
export type DeepLinkTarget = {
    /** In-app path, e.g. `/f/abc`. */
    pathname: string;
    /** Query params, still on the wire (routes decode them). */
    params: Record<string, string>;
    /** pathname + query, for carrying the whole link through login. */
    fullPath: string;
};

export type DeepLinkWithData = {
    type: 'route' | 'invalid';
    url: string;
    data?: DeepLinkTarget;
};

export interface LaunchProps {
    extra?: DeepLinkWithData;
    launchType: LaunchType;
    launchError?: boolean;
    serverUrl?: string;
    displayName?: string;
    coldStart?: boolean;
}

export type {LaunchType};
