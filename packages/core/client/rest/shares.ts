import type {LinkType, Permission} from '@plaatfm/core/client/rest/types';

/**
 * Share shapes built from Graph permissions. The API calls themselves live in
 * `permissions.ts`; this module is the mapping the UI consumes.
 */
export type Share = {
    id: string;
    shareType: number;
    expirationDateTime?: string;
};

export type LinkShare = Share & {
    displayName?: string;
    hasPassword: boolean;
    type: LinkType;
    webUrl: string;
    preventsDownload?: boolean;
};

export type CollaboratorShare = Share & {
    sharedWith: {id?: string; displayName?: string; '@libre.graph.userType'?: string};
    roles: string[];
};

export const isLinkPermission = (p: Permission): boolean => !!p.link;

export function toLinkShare(p: Permission): LinkShare {
    return {
        id: p.id ?? '',
        shareType: 3,
        expirationDateTime: p.expirationDateTime ?? undefined,
        displayName: p.link?.['@libre.graph.displayName'],
        hasPassword: !!p.hasPassword,
        type: (p.link?.type as LinkType) ?? 'view',
        webUrl: p.link?.webUrl ?? '',
        preventsDownload: p.link?.preventsDownload,
    };
}

export function toCollaboratorShare(p: Permission): CollaboratorShare | undefined {
    const identity = p.grantedToV2?.user ?? p.grantedToV2?.group;
    if (!identity) return undefined;
    return {
        id: p.id ?? '',
        shareType: p.grantedToV2?.group ? 1 : 0,
        expirationDateTime: p.expirationDateTime ?? undefined,
        sharedWith: identity,
        roles: p.roles ?? [],
    };
}
