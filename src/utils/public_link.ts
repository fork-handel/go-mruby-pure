import {can} from '@/utils/resource_permissions';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

/**
 * What a resolved public-link root should do. The order follows
 * opencloud-web's `resolvePublicLink.vue`: an explicit `redirectUrl` wins,
 * then create/upload permission, then a single-file link, then browsing.
 */
export type PublicLinkTarget =
    | {type: 'upload'}
    | {type: 'file'; path: string}
    | {type: 'redirect'; path: string}
    | {type: 'browse'; path: string};

export function resolvePublicLinkTarget(self: Resource, path: string, redirectUrl?: string): PublicLinkTarget {
    if (redirectUrl) {
        return {type: 'redirect', path: redirectUrl};
    }
    // DavPermission: C = create file, K = create folder.
    if (can(self, 'C') || can(self, 'K')) {
        return {type: 'upload'};
    }
    if (self.type === 'file') {
        return {type: 'file', path: self.path};
    }
    return {type: 'browse', path};
}
