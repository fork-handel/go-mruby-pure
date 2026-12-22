import type {Resource} from '@plaatfm/core/client/rest/webdav';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
import ResourceName from '@/screens/logged_in/files/ResourceName';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * search() REPORTs against `/dav/spaces/`, so each result's `path` still
 * carries its drive id as the first segment: `/spaces/<driveId>/<real path>`
 * — split it back out. Every search screen needs this to act on a result
 * (open it, run it through the action sheet), so it stays a named export
 * alongside the row component below.
 */
export function splitDriveId(resource: Resource): {driveId: string; path: string} {
    const match = resource.path.match(/^\/spaces\/([^/]+)(\/.*)?$/);
    return {driveId: match?.[1] ?? '', path: match?.[2] || '/'};
}

/** The parent folder a result sits in, for the line under its name. */
function parentFolder(path: string, name: string): string {
    const dir = path.slice(0, path.length - name.length).replace(/\/+$/, '');
    return dir || '/';
}

/**
 * Ported from web-pkg/src/components/Search/ResourcePreview.vue: one result
 * row — icon, name, and the folder it lives in. The Vue component also
 * resolves a clickable `resourceLink` and lazily loads a thumbnail preview
 * (`useResourceLink`, `useLoadPreview`, an `IntersectionObserver`); neither
 * is ported — callers already know how to open/act on a `Resource` via
 * `splitDriveId` above, and there's no thumbnail endpoint wired into
 * `src/api` for search results to fetch from.
 */
export default function ResourcePreview({
    resource,
    onPress,
    onLongPress,
}: {
    resource: Resource;
    onPress?: () => void;
    onLongPress?: () => void;
}) {
    const {path} = splitDriveId(resource);

    return (
        <GtkButton
            testID={resource.name}
            onPress={onPress}
            onLongPress={onLongPress}
            className='flex-row items-center gap-2 border-t px-4 py-2'
        >
            <ResourceIcon resource={resource} />
            <GtkBox className='min-w-0 flex-1'>
                <ResourceName resource={resource} />
                <GtkLabel numberOfLines={1} className=''>
                    {parentFolder(path, resource.name)}
                </GtkLabel>
            </GtkBox>
        </GtkButton>
    );
}
