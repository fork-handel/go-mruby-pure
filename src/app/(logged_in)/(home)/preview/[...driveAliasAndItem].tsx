import {type MenuSelection} from '@plaatfm/extension-system/menuItem';
import {isEnabled, menuArgs} from '@/extensions/menuItem';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {APP_PREVIEW_TOOLBAR_ACTIONS} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Platform} from 'react-native';
import {useLocalSearchParams} from 'expo-router';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {confirm, prompt} from '@plaatfm/core/utils/dialogs_store';
import type {AppTopBarAction} from '@plaatfm/core/types/components/app_top_bar';
import AppWrapper from '@/components/shell/AppWrapper';
import CanvasTools from '@/screens/logged_in/preview/CanvasTools';
import Filmstrip from '@/screens/logged_in/preview/Filmstrip';
import MediaAudio from '@plaatfm/preview-extension-audio/components/MediaAudio';
import MediaImage from '@plaatfm/preview-extension-image/components/MediaImage';
import MediaMotionPhoto from '@plaatfm/preview-extension-motion-photo/components/MediaMotionPhoto';
import MediaVideo from '@plaatfm/preview-extension-video/components/MediaVideo';
import {useFileClaims} from '@/hooks/apps';
import {defaultAppFor} from '@plaatfm/core/utils/file_claims';
import type {MediaFile, PreviewHandlerChrome} from '@plaatfm/extension-system';
import {ExternalPreview} from '@/app/(logged_in)/(home)/f/[fileId]';
import {getPreviewHandler} from '@plaatfm/extension-system/previewHandlers';
import {isMotionOrLivePhoto, useMotionPhoto} from '@plaatfm/preview-extension-motion-photo/queries/useMotionPhoto';
import {parentPath} from '@plaatfm/core/utils/path';
import ViewerDetails from '@/components/shell/ViewerDetails';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import GtkBox from '@plaatfm/ui/GtkBox';
import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';
import {observeResourcesByParentPath} from '@plaatfm/core/queries/servers/resource';
import {resolveDriveAlias} from '@plaatfm/core/utils/drive_alias';
import {folderHref, navigateToPath, navigateToPreview} from '@plaatfm/core/utils/navigation';
import {resourceModelToResource} from '@plaatfm/core/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@plaatfm/core/client/domain';

type WithDatabaseArgs = {database: Database};
type RouteProps = {drives: Space[]};

const MEDIA_MIME_PREFIXES = ['image/', 'video/', 'audio/'];

/** Panzoom's defaults in MediaImage.vue. */
const MIN_SCALE = 0.5;
const MAX_SCALE = 10;
const ZOOM_STEP = 0.1;

const enhance = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
}));

const enhanceResources = withObservables(
    ['driveId', 'folder'],
    ({database, driveId, folder}: {database: Database; driveId: string; folder: string}) => ({
        resourceModels: observeResourcesByParentPath(database, driveId, folder),
    }),
);

const PreviewForDrive = withDatabase(enhanceResources(PreviewForDriveInner));

function PreviewRoute({drives}: RouteProps) {
    const params = useLocalSearchParams<{driveAliasAndItem?: string | string[]}>();
    const segments = ([] as string[]).concat(params.driveAliasAndItem ?? []);
    const serverUrl = useServerUrl();
    const [drivesLoading, setDrivesLoading] = useState(!drives.length);
    const [drivesError, setDrivesError] = useState<unknown>();

    useDidMount(() => {
        fetchDrives(serverUrl)
            .then((result) => {
                if ('error' in result) {
                    setDrivesError(result.error);
                }
            })
            .finally(() => setDrivesLoading(false));
    });

    const {drive, path} = resolveDriveAlias(drives, segments);
    const folder = parentPath(path);

    if (drivesError && !drive) {
        return (
            <AppWrapper isLoading={false} loadingError={{message: (drivesError as Error).message}}>
                {null}
            </AppWrapper>
        );
    }

    if (!drive) {
        return (
            <AppWrapper isLoading={drivesLoading} loadingError={!drivesLoading ? {message: 'File not found'} : null}>
                {null}
            </AppWrapper>
        );
    }

    return (
        <PreviewForDrive
            drive={drive as Space & {driveAlias?: string; id: string}}
            driveId={drive.id}
            path={path}
            folder={folder}
        />
    );
}

function PreviewForDriveInner({
    drive,
    path,
    resourceModels,
}: {
    drive: Space & {driveAlias?: string; id: string};
    driveId: string;
    path: string;
    folder: string;
    resourceModels: ResourceModel[];
}) {
    const serverUrl = useServerUrl();
    const {menuItem: toolbarActions} = useExtensionPoint(APP_PREVIEW_TOOLBAR_ACTIONS);
    const {request} = useExtensionBus();
    const folder = parentPath(path);
    const [isLoading, setIsLoading] = useState(!resourceModels.length);
    const [error, setError] = useState<unknown>();

    const load = useCallback(async () => {
        const result = await fetchResourcesByPath(serverUrl, drive.id, folder);
        if ('error' in result) {
            setError(result.error);
        } else {
            setError(undefined);
        }
    }, [drive.id, folder, serverUrl]);

    useEffect(() => {
        let cancelled = false;
        if (!resourceModels.length) setIsLoading(true);
        load().finally(() => {
            if (!cancelled) setIsLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [load]);

    const resources = useMemo(() => resourceModels.map(resourceModelToResource), [resourceModels]);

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

    const mediaFiles: MediaFile[] = useMemo(
        () =>
            resources
                .filter((r) => r.type === 'file' && MEDIA_MIME_PREFIXES.some((p) => r.mime?.startsWith(p)))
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
        [resources],
    );

    const index = Math.max(
        0,
        mediaFiles.findIndex((f) => f.resource.path === path),
    );
    const activeFile = mediaFiles[index];

    // The shell mounts exactly one preview component per file: the
    // handler extension its claim resolves to, by mime type / extension.
    // Media handlers keep the filmstrip/tools treatment below; every
    // other preview extension (pdf, epub, the editors, external preview) renders its
    // view in this same shell, registering save actions / tools / its
    // unsaved-changes guard through `setChrome`.
    const requestedResource = resources.find((r) => r.path === path) ?? activeFile?.resource;
    const claims = useFileClaims();
    const claim = useMemo(
        () => (requestedResource ? defaultAppFor(claims, requestedResource) : undefined),
        [claims, requestedResource],
    );
    const [handlerChrome, setHandlerChrome] = useState<PreviewHandlerChrome>({});
    useEffect(() => {
        setHandlerChrome({});
    }, [requestedResource?.id]);
    const closeToFolder = useCallback(() => {
        const href = folderHref(drive.driveAlias, path);
        if (href) navigateToPath(href);
    }, [drive.driveAlias, path]);
    const isMediaBranch =
        Boolean(activeFile) &&
        (!claim?.app ||
            ['preview-image', 'preview-video', 'preview-audio', 'preview-motion-photo'].includes(claim.app));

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

    /**
     * The top-bar actions registered at `app.preview.toolbar-actions`.
     *
     * `toolbarActions` is a fresh array on every extension-store emission, and
     * this screen is itself subscribed to that store (AppWrapper registers the
     * header into it). Keying the memo on the actions' contents rather than the
     * array keeps `mainActions` stable across those emissions: a dependency
     * that changes on every render re-registers the header forever, which is
     * React's "Maximum update depth exceeded".
     */
    const toolbarActionsRef = useRef(toolbarActions);
    toolbarActionsRef.current = toolbarActions;
    const toolbarKey = toolbarActions.map((action) => action.id).join('\u0000');

    const ctx = useMemo<MenuSelection | undefined>(
        () =>
            activeFile
                ? {
                      serverUrl,
                      driveId: drive.id,
                      path: activeFile.resource.path,
                      resources: [activeFile.resource],
                      drive,
                      navigate: navigateToPath,
                      prompt,
                      confirm,
                  }
                : undefined,
        [activeFile, drive, serverUrl],
    );

    const mainActions = useMemo<AppTopBarAction[]>(() => {
        if (!ctx) return [];
        return toolbarActionsRef.current
            .filter((item) => isEnabled(item, ctx))
            .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))
            .map((action) => ({
                id: action.id,
                label: action.label,
                icon: action.icon ?? 'dot',
                onPress: () => void request(action.action, menuArgs(action, ctx)),
            }));
    }, [ctx, toolbarKey, request]);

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

    const failure = error;
    const loadingError = failure
        ? {message: (failure as Error).message}
        : !isLoading && !requestedResource
          ? {message: 'File not found'}
          : !isLoading && requestedResource && !activeFile && !claim
            ? {message: `No preview application for ${requestedResource.name}`}
            : null;

    // AdwWindowTitle's second line: where this file sits in the folder, then
    // what it is -- the strip shows the sequence, the subtitle counts it.
    const subtitle = activeFile
        ? [mediaFiles.length > 1 ? `${index + 1} of ${mediaFiles.length}` : null, formatSize(activeFile.resource.size)]
              .filter(Boolean)
              .join('\u00b7')
        : undefined;

    const handlerProps = requestedResource
        ? {
              driveId: drive.id,
              driveAlias: drive.driveAlias,
              path,
              resource: requestedResource,
              onClose: closeToFolder,
              setChrome: setHandlerChrome,
          }
        : null;

    // Dispatch is by resolved claim, never by app-id switch: the claim
    // machinery already resolved this file's mime type / extension (with
    // priority and secure-view gating) to a handler app. If that app
    // registered an internal component, render it; a claim with no
    // registered component is an external preview app, rendered in the
    // generic external frame. The shell decides internal vs external.
    const Handler = handlerProps && claim?.app ? getPreviewHandler(claim.app) : undefined;
    const handlerView =
        handlerProps && Handler ? (
            <Handler {...handlerProps} claim={claim} />
        ) : handlerProps && claim ? (
            <ExternalPreview {...handlerProps} claim={claim} />
        ) : null;

    return (
        <AppWrapper
            isLoading={isLoading && !activeFile && !requestedResource}
            loadingError={loadingError}
            resource={requestedResource ?? activeFile?.resource}
            subtitle={isMediaBranch ? subtitle : requestedResource ? formatSize(requestedResource.size) : undefined}
            mainActions={[...mainActions, ...((handlerChrome.mainActions ?? []) as unknown as AppTopBarAction[])]}
            menuActions={(handlerChrome.menuActions ?? []) as unknown as AppTopBarAction[]}
            onClose={handlerChrome.onCloseRequest ? () => void handlerChrome.onCloseRequest?.() : undefined}
            closeHref={handlerChrome.onCloseRequest ? undefined : folderHref(drive.driveAlias, path)}
            tools={handlerChrome.tools ?? tools}
            details={
                requestedResource ? (
                    <ViewerDetails resource={requestedResource} driveId={drive.id} />
                ) : activeFile ? (
                    <ViewerDetails resource={activeFile.resource} driveId={drive.id} />
                ) : null
            }
        >
            <GtkBox className='min-h-0 flex-1'>
                <GtkBox className='min-h-0 flex-1 items-center justify-center overflow-hidden'>
                    {isMediaBranch && activeFile ? (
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
                            <MediaImage
                                driveId={drive.id}
                                file={activeFile}
                                currentImageRotation={currentImageRotation}
                                zoom={zoom}
                            />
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
                    ) : (
                        handlerView
                    )}
                </GtkBox>
                {photoRoll && !fullscreen && isMediaBranch ? (
                    <Filmstrip driveId={drive.id} activeIndex={index} items={mediaFiles} onSelect={goTo} />
                ) : null}
            </GtkBox>
        </AppWrapper>
    );
}

export default withDatabase(enhance(PreviewRoute));
