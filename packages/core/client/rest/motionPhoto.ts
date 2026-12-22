import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

export interface ClientMotionPhotoMix {
    motionPhotoVideoBytes: (driveId: string, resource: Resource) => Promise<ArrayBuffer>;
}

const PAIRED_VIDEO_SEARCH_LIMIT = 10;

export const isMotionPhoto = (resource?: Resource) =>
    !!resource?.motionPhoto && Object.keys(resource.motionPhoto).length > 0;

export const isLivePhoto = (resource?: Resource) =>
    !isMotionPhoto(resource) && !!resource?.livePhoto?.contentId && !!resource.mime?.startsWith('image/');

export const isMotionOrLivePhoto = (resource?: Resource) => isMotionPhoto(resource) || isLivePhoto(resource);

export function videoOffset(resource?: Resource) {
    if (!resource || !isMotionPhoto(resource)) return null;
    const size = Number(resource.size);
    const videoSize = Number(resource.motionPhoto?.videoSize);
    if (!Number.isFinite(size) || !Number.isFinite(videoSize) || videoSize <= 0) return null;
    const offset = size - videoSize;
    return Number.isFinite(offset) && offset >= 0 ? offset : null;
}

export const canPlayMotionPhoto = (resource?: Resource) => isLivePhoto(resource) || videoOffset(resource) !== null;

export function stillTimestampSeconds(resource: Resource, duration?: number) {
    if (isLivePhoto(resource)) {
        return Number.isFinite(duration) ? duration! / 2 : null;
    }
    const us = Number(resource.motionPhoto?.presentationTimestampUs);
    return Number.isFinite(us) && us >= 0 ? us / 1_000_000 : null;
}

function splitDriveId(resource: Resource) {
    const match = resource.path.match(/^\/spaces\/([^/]+)(\/.*)?$/);
    return {driveId: match?.[1] ?? '', path: match?.[2] || '/'};
}

const ClientMotionPhoto = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        motionPhotoVideoBytes = async (driveId: string, resource: Resource) => {
            if (isLivePhoto(resource)) {
                const contentId = String(resource.livePhoto?.contentId);
                const {resources} = await (this as any).search(
                    `livePhoto.contentId:"${contentId}"`,
                    PAIRED_VIDEO_SEARCH_LIMIT,
                );
                const hit = (resources as Resource[]).find((r) => r.mime?.startsWith('video/'));
                if (!hit) throw new Error('paired video of the live photo not found');
                const {driveId: d, path} = splitDriveId(hit);
                const {bytes} = await (this as any).getBytes(d, path);
                return bytes as ArrayBuffer;
            }

            const offset = videoOffset(resource);
            if (offset === null) throw new Error('resource is not a playable motion photo');
            const {bytes, status} = await (this as any).getBytes(driveId, resource.path, offset);
            return status === 200 ? (bytes as ArrayBuffer).slice(offset) : (bytes as ArrayBuffer);
        };
    };

export default ClientMotionPhoto;
