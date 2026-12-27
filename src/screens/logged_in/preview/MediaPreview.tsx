import {withDatabase} from '@nozbe/watermelondb/react';
import AppHost from '@/components/app-host/AppHost';
import AppWrapper from '@/components/shell/AppWrapper';
import ViewerDetails from '@/components/shell/ViewerDetails';
import {
    useFileChrome,
    useFileClaim,
    useFolderResources,
    withFolderResources,
    type FileScreenProps,
} from '@/hooks/open_file';
import {useFileClaims} from '@/hooks/apps';
import {PREVIEW_MEDIA_APPS, useMediaViewer} from '@/screens/logged_in/preview/useMediaViewer';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import GtkBox from '@plaatfm/ui/GtkBox';

import type ResourceModel from '@plaatfm/core/database/models/server/resource';

/**
 * `/preview`: the read-only viewer. Pictures, video and audio get the carousel, the canvas tools and the
 * filmstrip; any other file is opened in its app, with a read token, in the same frame.
 */
function MediaPreviewInner({
    drive,
    driveId,
    path,
    folder,
    resourceModels,
}: FileScreenProps & {resourceModels: ResourceModel[]}) {
    const {resources, isLoading, error} = useFolderResources({drive, folder, resourceModels});
    const claims = useFileClaims();
    const {activeFile, tools, subtitle, stage, filmstrip} = useMediaViewer({drive, path, resources, claims});

    const resource = resources.find((r) => r.path === path) ?? activeFile?.resource;
    const claim = useFileClaim(resource);
    const chrome = useFileChrome({drive, path, resourceId: resource?.id, actionResource: activeFile?.resource});

    const isMedia = Boolean(activeFile) && (!claim?.app || PREVIEW_MEDIA_APPS.includes(claim.app));

    const loadingError = error
        ? {message: (error as Error).message}
        : !isLoading && !resource
          ? {message: 'File not found'}
          : !isLoading && resource && !activeFile && !claim
            ? {message: `No preview application for ${resource.name}`}
            : null;

    return (
        <AppWrapper
            isLoading={isLoading && !resource}
            loadingError={loadingError}
            resource={resource}
            subtitle={isMedia ? subtitle : resource ? formatSize(resource.size) : undefined}
            details={resource ? <ViewerDetails resource={resource} driveId={driveId} /> : null}
            {...chrome.appWrapperProps(tools)}
        >
            <GtkBox className='min-h-0 flex-1 bg-background'>
                <GtkBox className={`min-h-0 flex-1 overflow-hidden ${isMedia ? 'items-center justify-center' : ''}`}>
                    {isMedia ? (
                        stage
                    ) : resource && claim ? (
                        <AppHost
                            kind='file'
                            claim={claim}
                            mode='read'
                            driveId={driveId}
                            driveAlias={drive.driveAlias}
                            path={path}
                            resource={resource}
                            onClose={chrome.closeToFolder}
                            setChrome={chrome.setChrome}
                        />
                    ) : null}
                </GtkBox>
                {isMedia ? filmstrip : null}
            </GtkBox>
        </AppWrapper>
    );
}

export const MediaPreview = withDatabase(withFolderResources(MediaPreviewInner)) as unknown as (
    props: FileScreenProps,
) => React.ReactElement;
