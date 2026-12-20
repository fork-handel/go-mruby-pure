import type { Resource } from "@/api/rest/webdav";

/**
 * Ported from web-app-preview/src/helpers/types.ts. `url` is dropped in favour
 * of driveId + resource.path — every RN source pulls bytes through
 * webdav.source() (auth headers), it never gets a bare URL prop.
 */
export type MediaFile = {
  id: string;
  name: string;
  ext: string;
  mimeType: string;
  isVideo: boolean;
  isImage: boolean;
  isAudio: boolean;
  /** web's `isMotionOrLivePhoto(file)` — an embedded clip or a paired one. */
  isMotionOrLivePhoto: boolean;
  resource: Resource;
};
