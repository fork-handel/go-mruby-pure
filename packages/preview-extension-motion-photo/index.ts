import { defineApp } from "@plaatfm/extension-system/internal/app";

/**
 * Motion/live-photo handler for the preview host.
 *
 * Claims nothing by mime type: motion photos are detected by embedded
 * metadata (isMotionOrLivePhoto — resource.motionPhoto, or image/* with
 * livePhoto.contentId), and the preview route checks that before the
 * image handler. The still under the clip is the image handler's
 * component (MediaMotionPhoto renders MediaImage).
 */
export default defineApp({
  setup: () => ({
    appInfo: {
      name: "Motion Photo Preview",
      icon: "eye",
      extensions: [],
    },
  }),
});
