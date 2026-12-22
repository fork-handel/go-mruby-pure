import {getBaseUrl, getRequestHeaders} from '@plaatfm/core/client/useWebdavSource';

/**
 * The Collaboration service's font management endpoints, behind the Office
 * admin settings screen — ported from web-app-office-settings/src/App.vue.
 * The requests themselves live in `@plaatfm/core/commands/remote/office`; this module only
 * describes the data and builds the preview source.
 */
export type Font = {
    file: string;
    family: string;
    copyright: string;
    version: string;
    trademark: string;
    manufacturer: string;
    designer: string;
    description: string;
    vendor_url: string;
    designer_url: string;
    license: string;
    license_url: string;
    uri: string;
};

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
