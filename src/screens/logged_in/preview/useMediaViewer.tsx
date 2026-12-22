import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Platform} from 'react-native';
import CanvasTools from '@/screens/logged_in/preview/CanvasTools';
import Filmstrip from '@/screens/logged_in/preview/Filmstrip';
import MediaAudio from '@plaatfm/preview-extension-audio/components/MediaAudio';
import MediaImage from '@plaatfm/preview-extension-image/components/MediaImage';
import MediaMotionPhoto from '@plaatfm/preview-extension-motion-photo/components/MediaMotionPhoto';
import MediaVideo from '@plaatfm/preview-extension-video/components/MediaVideo';
import {isMotionOrLivePhoto, useMotionPhoto} from '@plaatfm/preview-extension-motion-photo/queries/useMotionPhoto';
import {openWithClaims} from '@plaatfm/core/utils/file_claims';
import {navigateToPreview} from '@plaatfm/core/utils/navigation';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import type {useFileClaims} from '@/hooks/apps';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {MediaFile} from '@plaatfm/extension-system';

type Input = {
    drive: {id: string; driveAlias?: string};
    path: string;
    /** The folder's resources: the carousel is made of the ones the preview can show. */
    resources: Resource[];
    claims: ReturnType<typeof useFileClaims>;
};

/** The built-in apps whose claims make a file the preview's own (shown with the filmstrip and canvas tools). */
export const PREVIEW_MEDIA_APPS = ['preview-image', 'preview-video', 'preview-audio', 'preview-motion-photo'];

/** Panzoom's defaults in MediaImage.vue. */
const MIN_SCALE = 0.5;
const MAX_SCALE = 10;
const ZOOM_STEP = 0.1;

/**
 * web-app-preview's viewer, as one piece the file shell can drop in: the carousel of the folder's media, the
 * zoom / rotate / motion state its canvas tools drive, arrow-key and shift-wheel input, and the stage and
 * filmstrip they act on. The shell decides whether the open file is one of these (`activeFile`); this holds
 * everything that only matters when it is.
 */
export function useMediaViewer({drive, path, resources, claims}: Input) {
    const [currentImageRotation, setCurrentImageRotation] = useState(0);
    const [zoom, setZoom] = useState(1);
    const [fullscreen, setFullscreen] = useState(false);
    // MediaControls.vue's `togglePhotoRoll`: the strip is a view option.
    const [photoRoll, setPhotoRoll] = useState(true);
    const [motionLooping, setMotionLooping] = useState(false);
    // Media autoplays when the screen opens or auto-advances, but not when the
    // user picks the next file themselves.
    const [isAutoPlayEnabled, setIsAutoPlayEnabled] = useState(true);
    const isAutoAdvancing = useRef(false);

    // web-app-preview's carousel: the files its claims can open (mime type plus each claim's `canOpen`,
    // e.g. a raster image needs a server preview) -- not everything that merely looks like media.
    const mediaFiles: MediaFile[] = useMemo(
        () =>
            resources
                .filter(
                    (r) =>
                        r.type === 'file' &&
                        openWithClaims(claims, r).some((claim) => claim.app && PREVIEW_MEDIA_APPS.includes(claim.app)),
                )
                .map((r) => ({
                    id: r.id,
                    name: r.name,
                    ext: r.name.split('.').pop() ?? '',
                    mimeType: r.mime ?? '',
                    isVideo: !!r.mime?.startsWith('video/'),
                    isImage: !!r.mime?.startsWith('image/'),
                    isAudio: !!r.mime?.startsWith('audio/'),
                    isMotionOrLivePhoto: isMotionOrLivePhoto(r),
                    resource: r,
                })),
        [resources, claims],
    );

    const foundIndex = mediaFiles.findIndex((f) => f.resource.path === path);
    const index = Math.max(0, foundIndex);
    // The requested file when the preview can show it. Only while the folder is still loading does the
    // first media file stand in; a loaded file the preview cannot open must not turn into a neighbour.
    const activeFile =
        foundIndex >= 0
            ? mediaFiles[foundIndex]
            : resources.some((r) => r.path === path)
              ? undefined
              : mediaFiles[index];

    // The clip is shared by the viewer and the controls' motion button, so the
    // screen holds it rather than the source component.
    const motion = useMotionPhoto(drive.id, activeFile?.isMotionOrLivePhoto ? activeFile.resource : undefined);

    // Autoplay once on open; the motion button loops instead.
    useEffect(() => {
        setMotionLooping(false);
        if (activeFile?.isMotionOrLivePhoto) motion.play();
    }, [activeFile?.resource.id]);

    const toggleMotion = useCallback(() => {
        setMotionLooping(!motion.isPlaying);
        if (motion.isPlaying) motion.stop();
        else motion.play();
    }, [motion.isPlaying, motion.play, motion.stop]);

    // useImageControls.ts: the rotation wraps through a full turn in each
    // direction rather than snapping, because MediaImage.vue's setTransform
    // reads -270/-180/-90 as well as 90/180/270.
    const rotateLeft = useCallback(() => setCurrentImageRotation((r) => (r === -270 ? 0 : r - 90)), []);
    const rotateRight = useCallback(() => setCurrentImageRotation((r) => (r === 270 ? 0 : r + 90)), []);

    /** `resetImage`: rotation back to zero and the canvas back to fit. */
    const resetImage = useCallback(() => {
        setCurrentImageRotation(0);
        setZoom(1);
    }, []);

    // Panzoom's bounds in MediaImage.vue -- minScale 0.5, maxScale 10, and
    // `zoomIn/zoomOut({ step: 0.1 })`, which is a tenth of the current scale.
    const zoomIn = useCallback(() => setZoom((z) => Math.min(MAX_SCALE, z * (1 + ZOOM_STEP))), []);
    const zoomOut = useCallback(() => setZoom((z) => Math.max(MIN_SCALE, z / (1 + ZOOM_STEP))), []);

    // MediaImage.vue's `onWheelEvent`: shift is the modifier, and the default
    // is prevented so the page does not scroll under the picture.
    useEffect(() => {
        // A wheel is a web event: `window` exists on native but has no
        // addEventListener, so this throws on mount for every file type.
        if (Platform.OS !== 'web') return;

        const onWheel = (event: WheelEvent) => {
            if (!event.shiftKey) return;
            event.preventDefault();
            if (event.deltaY < 0) zoomIn();
            else if (event.deltaY > 0) zoomOut();
        };

        window.addEventListener('wheel', onWheel, {passive: false});
        return () => window.removeEventListener('wheel', onWheel);
    }, [zoomIn, zoomOut]);

    const goTo = useCallback(
        (nextIndex: number) => {
            const file = mediaFiles[nextIndex];
            if (!file) return;
            resetImage();
            if (isAutoAdvancing.current) isAutoAdvancing.current = false;
            else setIsAutoPlayEnabled(false);
            navigateToPreview(drive.driveAlias ?? '', file.resource.path);
        },
        [drive.driveAlias, mediaFiles, resetImage],
    );

    // App.vue binds left/up to the previous file and right/down to the next on
    // the stage itself. Bound to the window here: this screen has no focusable
    // stage, and nothing else on it reads the arrows.
    useEffect(() => {
        if (Platform.OS !== 'web') return;

        const onKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            // Not while typing -- the details pane has a tag entry and a rename field.
            if (target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? '')) {
                return;
            }

            const step = {ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1}[event.key];
            if (step === undefined) return;

            event.preventDefault();
            goTo(index + step);
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [goTo, index]);

    /** Play the next track, unless this was the last. */
    function onAudioEnded() {
        if (index + 1 >= mediaFiles.length) return;
        isAutoAdvancing.current = true;
        setIsAutoPlayEnabled(true);
        goTo(index + 1);
    }

    const showImageControls = Boolean(activeFile?.isImage || activeFile?.isMotionOrLivePhoto);
    const showMotionControl = Boolean(activeFile?.isMotionOrLivePhoto);

    const tools = useMemo(
        () => (
            <CanvasTools
                zoom={zoom}
                onZoomIn={zoomIn}
                onZoomOut={zoomOut}
                onRotateLeft={rotateLeft}
                onRotateRight={rotateRight}
                onReset={resetImage}
                fullscreen={fullscreen}
                onToggleFullscreen={() => setFullscreen((v) => !v)}
                photoRoll={photoRoll}
                onTogglePhotoRoll={() => setPhotoRoll((v) => !v)}
                showImageControls={showImageControls}
                showMotionControl={showMotionControl}
                isMotionPlaying={motion.isPlaying}
                onToggleMotion={toggleMotion}
            />
        ),
        [
            fullscreen,
            motion.isPlaying,
            photoRoll,
            resetImage,
            rotateLeft,
            rotateRight,
            showImageControls,
            showMotionControl,
            toggleMotion,
            zoom,
            zoomIn,
            zoomOut,
        ],
    );

    // AdwWindowTitle's second line: where this file sits in the folder, then
    // what it is -- the strip shows the sequence, the subtitle counts it.
    const subtitle = activeFile
        ? [mediaFiles.length > 1 ? `${index + 1} of ${mediaFiles.length}` : null, formatSize(activeFile.resource.size)]
              .filter(Boolean)
              .join('·')
        : undefined;

    const stage = activeFile ? (
        activeFile.isMotionOrLivePhoto ? (
            <MediaMotionPhoto
                driveId={drive.id}
                file={activeFile}
                currentImageRotation={currentImageRotation}
                isPlaying={motion.isPlaying}
                isLoading={motion.isLoading}
                videoUri={motion.uri}
                looping={motionLooping}
                onEnded={motion.stop}
            />
        ) : activeFile.isImage ? (
            <MediaImage driveId={drive.id} file={activeFile} currentImageRotation={currentImageRotation} zoom={zoom} />
        ) : activeFile.isVideo ? (
            <MediaVideo driveId={drive.id} file={activeFile} isAutoPlayEnabled={isAutoPlayEnabled} />
        ) : (
            <MediaAudio
                driveId={drive.id}
                file={activeFile}
                isAutoPlayEnabled={isAutoPlayEnabled}
                onEnded={onAudioEnded}
            />
        )
    ) : null;

    const filmstrip =
        photoRoll && !fullscreen ? (
            <Filmstrip driveId={drive.id} activeIndex={index} items={mediaFiles} onSelect={goTo} />
        ) : null;

    return {activeFile, tools, subtitle, stage, filmstrip};
}
