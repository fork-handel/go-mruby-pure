import {getBaseUrl, getRequestHeaders} from '@plaatfm/core/client/useWebdavSource';

import type {Font} from '@plaatfm/core/types/office/font';

/**
 * The Collaboration service's font management endpoints, behind the Office
 * admin settings screen — ported from web-app-office-settings/src/App.vue.
 * The requests themselves live in `@plaatfm/core/commands/remote/office`; this module only
 * describes the data and builds the preview source.
 */
function collaborationUrl(serverUrl: string, path: string) {
    return `${getBaseUrl(serverUrl).replace(/\/+$/, '')}/collaboration${path}`;
}

/** For <Image>, same {uri, headers} shape as webdav.ts's source(). */
export function fontPreviewSource(serverUrl: string, font: Font) {
    return {
        uri: collaborationUrl(serverUrl, `/fonts/preview/${encodeURIComponent(font.file)}`),
        headers: getRequestHeaders(serverUrl),
    };
}
