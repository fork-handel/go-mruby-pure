import {withDatabase} from '@nozbe/watermelondb/react';
import {useEffect} from 'react';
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
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import GtkBox from '@plaatfm/ui/GtkBox';
import {isMediaResource} from '@plaatfm/core/utils/media';
import {navigateToPath, navigateToSpace, previewHref} from '@plaatfm/core/utils/navigation';

import type ResourceModel from '@plaatfm/core/database/models/server/resource';

/**
 * `/f/<fileId>`: a file opened for editing. Just its app -- opened with a write token where the file is
 * writable -- in the file header; no carousel, no filmstrip. Pictures, video and audio are the preview's
 * and are handed over to it; a folder goes to its file list.
 */
function FileEditorInner({
    drive,
    driveId,
    path,
    folder,
    resourceModels,
}: FileScreenProps & {resourceModels: ResourceModel[]}) {
    const {resources, isLoading, error} = useFolderResources({drive, folder, resourceModels});
    const resource = resources.find((r) => r.path === path);
    const claim = useFileClaim(resource);
    const chrome = useFileChrome({drive, path, resourceId: resource?.id});

    const handedOver = resource?.type === 'folder' || (resource ? isMediaResource(resource) : false);
    useEffect(() => {
        if (!resource || !drive.driveAlias) return;
        if (resource.type === 'folder') navigateToSpace(drive.driveAlias, resource.path, true);
        else if (isMediaResource(resource))
            navigateToPath(previewHref(drive.driveAlias, resource.path), undefined, true);
    }, [resource?.id, drive.driveAlias]);

    const loadingError = error
        ? {message: (error as Error).message}
        : !isLoading && !resource
          ? {message: 'File not found'}
          : !isLoading && resource && !claim && !handedOver
            ? {message: `No application for ${resource.name}`}
            : null;

    return (
        <AppWrapper
            isLoading={isLoading && !resource}
            loadingError={loadingError}
            resource={resource}
            subtitle={resource ? formatSize(resource.size) : undefined}
            details={resource ? <ViewerDetails resource={resource} driveId={driveId} /> : null}
            {...chrome.appWrapperProps()}
        >
            <GtkBox className='min-h-0 flex-1 items-center justify-center overflow-hidden'>
                {resource && claim && !handedOver ? (
                    <AppHost
                        kind='file'
                        claim={claim}
                        mode='write'
                        driveId={driveId}
                        driveAlias={drive.driveAlias}
                        path={path}
                        resource={resource}
                        onClose={chrome.closeToFolder}
                        setChrome={chrome.setChrome}
                    />
                ) : null}
            </GtkBox>
        </AppWrapper>
    );
}

export const FileEditor = withDatabase(withFolderResources(FileEditorInner)) as unknown as (
    props: FileScreenProps,
) => React.ReactElement;
