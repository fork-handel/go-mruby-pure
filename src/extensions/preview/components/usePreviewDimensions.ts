import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

const WIDTHS = [1024, 1280, 1920, 2160];
const FALLBACK = 3840;

/**
 * Ported from web-app-preview/src/composables/usePreviewDimensions.ts. The
 * server scales to one of a few sizes rather than to the exact viewport, so
 * the thumbnail cache has a handful of entries per file instead of one per
 * window size.
 */
export function usePreviewDimensions() {
  const { width } = useWindowDimensions();
  const size = WIDTHS.find((w) => width <= w) ?? FALLBACK;
  // One object per size, not per render: this feeds the preview's image
  // source, and a new object there is a new image to load.
  // `processor: fit` is App.vue:301 -- the stage shows the whole picture, so
  // it must not be cropped to the box the way a list thumbnail is.
  return useMemo(() => ({ width: size, height: size, processor: "fit" as const }), [size]);
}
