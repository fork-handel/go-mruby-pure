import type {Resource} from '@plaatfm/core/client/rest/webdav';

/** What the read-only preview screen shows itself: pictures, video and audio. */
export const MEDIA_MIME_PREFIXES = ['image/', 'video/', 'audio/'];

export const isMediaResource = (resource: Pick<Resource, 'type' | 'mime'>) =>
    resource.type === 'file' && !!resource.mime && MEDIA_MIME_PREFIXES.some((prefix) => resource.mime!.startsWith(prefix));
