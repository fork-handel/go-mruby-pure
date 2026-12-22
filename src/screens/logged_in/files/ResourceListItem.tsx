import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {parentPath} from '@plaatfm/core/utils/path';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
import ResourceName from '@/screens/logged_in/files/ResourceName';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * ResourceListItem.vue: icon + name, optionally with the parent folder shown
 * underneath (used by search results and other cross-folder lists, via
 * `isPathDisplayed`). Dropped from the web version:
 *  - the thumbnail (`oc-image` from `resource.thumbnail`) and the motion-photo
 *    overlay — `Resource` has no `thumbnail` field, so this always falls back
 *    to `ResourceIcon`, same as the icon-only branch in the Vue template.
 *  - the "locked" tooltip on the icon — `Resource` has no `locked` field.
 *  - `term` highlighting — no search-match infra in this app yet.
 *  - `isFavoriteDisplayed`/`isExtensionDisplayed` — `ResourceName` here always
 *    shows the favourite star and folds the extension into `resource.name`,
 *    so there is nothing to toggle.
 */
export default function ResourceListItem({
    resource,
    isPathDisplayed = false,
    isResourceClickable = true,
    onPress,
    onPressParentFolder,
}: {
    resource: Resource;
    isPathDisplayed?: boolean;
    isResourceClickable?: boolean;
    onPress?: () => void;
    /** Only called when a parent path exists and the row's own path is shown. */
    onPressParentFolder?: (path: string) => void;
}) {
    const parent = isPathDisplayed ? parentPath(resource.path) : null;

    return (
        <GtkButton
            variant='plain'
            onPress={isResourceClickable ? onPress : undefined}
            disabled={!isResourceClickable}
            className='min-w-0 flex-1 flex-row items-center'
        >
            <ResourceIcon resource={resource} />
            <GtkBox className='min-w-0 flex-1 pl-2'>
                <ResourceName resource={resource} />
                {parent ? (
                    <GtkButton
                        variant='plain'
                        onPress={() => onPressParentFolder?.(parent)}
                        disabled={!onPressParentFolder}
                        className='mt-0.5 flex-row items-center'
                    >
                        <GtkImage name='folder' size={12} className='mr-1' />
                        <GtkLabel numberOfLines={1} className=''>
                            {parent}
                        </GtkLabel>
                    </GtkButton>
                ) : null}
            </GtkBox>
        </GtkButton>
    );
}
