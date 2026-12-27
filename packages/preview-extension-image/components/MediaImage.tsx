import { useMemo, useState, type ReactNode } from "react";
import AdwSpinner from "@plaatfm/ui/AdwSpinner";
import AdwStatusPage from "@plaatfm/ui/AdwStatusPage";
import { Image } from "expo-image";
import { withUniwind } from "uniwind";
import type { MediaFile } from "@plaatfm/extension-system";
import { useImageSource } from "@plaatfm/core/queries/useFileSource";
import { usePreviewDimensions } from "@plaatfm/preview-extension-image/components/usePreviewDimensions";
import GtkBox from "@plaatfm/ui/GtkBox";

const UniwindImage = withUniwind(Image);

/**
 * Ported from web-app-preview/src/components/Sources/MediaImage.vue.
 *
 * Dropped: pinch/wheel pan (needs gesture-handler + reanimated) and inline-svg
 * sanitization. Rotation and zoom stay — both are transform styles, driven by
 * the header bar's canvas tools.
 */
export default function MediaImage({
  driveId,
  file,
  currentImageRotation = 0,
  zoom = 1,
  children,
}: {
  driveId: string;
  file: MediaFile;
  /** Degrees, multiple of 90 — matches the Vue prop. */
  currentImageRotation?: number;
  /** 1 is fit-to-canvas, which is what `contentFit: contain` already gives. */
  zoom?: number;
  /** Overlaid on the still — the motion-photo clip is played here. */
  children?: ReactNode;
}) {
  // App.vue takes the server's scaled preview for an image, and the original
  // only when it cannot: a vault file's bytes are ciphertext the server
  // cannot render, and an SVG has no raster to scale. Everything else would
  // otherwise pull the full-size original to fill a window-sized box.
  const dimensions = usePreviewDimensions();
  const full = file.resource.isInVault || file.mimeType === "image/svg+xml";
  const imageSource = useImageSource(driveId, file.resource, full ? undefined : dimensions);
  // Keyed by the file, so stepping to the next image clears the error
  // without an effect to undo it.
  const [failedId, setFailedId] = useState<string>();
  const failed = failedId === file.resource.id;

  // On a quarter turn the picture's long edge lands across the stage's short
  // one, so a landscape image loses its ends. Upstream can leave it over the
  // edge because Panzoom lets you drag it back into view; there is no pan
  // here, so the turned image is fitted instead -- the same thing `contain`
  // already does for the unturned one.
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const quarterTurn = Math.abs(currentImageRotation) % 180 === 90;
  const fit =
    quarterTurn && stage.width && stage.height
      ? Math.min(stage.height / stage.width, stage.width / stage.height)
      : 1;

  // A fresh style object re-renders the image on every parent render; the
  // transform only changes when the canvas tools move it.
  const transform = useMemo(
    () => ({ transform: [{ rotate: `${currentImageRotation}deg` }, { scale: zoom * fit }] }),
    [currentImageRotation, zoom, fit],
  );

  if (!imageSource) {
    return (
      <GtkBox className="size-full items-center justify-center">
        <AdwSpinner />
      </GtkBox>
    );
  }

  // App.vue's `activeMediaFile.isError`: a preview the server refused, or
  // bytes that will not decode, must say so. Without this the stage simply
  // stayed empty, which is indistinguishable from one still loading.
  if (failed) {
    return (
      <AdwStatusPage
        icon="file-x"
        title="Could not load this file"
        description={file.name}
      />
    );
  }

  return (
    <GtkBox
      className="size-full overflow-hidden"
      onLayout={({ nativeEvent }) => setStage(nativeEvent.layout)}
    >
      {/* The transform goes on a plain View, not on the image. `withUniwind`
          stringifies a `style.transform` array into the class list -- the
          element came out with `class="... rotate(0deg) scale(1.95)"` and no
          transform at all, so zoom and rotate moved the readout and nothing
          else. */}
      <GtkBox className="size-full" style={transform}>
        <UniwindImage
          source={imageSource}
          accessibilityLabel={file.name}
          contentFit="contain"
          transition={150}
          onError={() => setFailedId(file.resource.id)}
          className="size-full"
        />
      </GtkBox>
      {children ? <GtkBox className="absolute inset-0">{children}</GtkBox> : null}
    </GtkBox>
  );
}
