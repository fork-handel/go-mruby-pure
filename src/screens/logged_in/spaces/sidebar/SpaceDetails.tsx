import {APP_FILES_SIDEBAR_SPACE_DETAILS_TABLE} from '@plaatfm/extension-system/extension-points';
import type {Drive} from '@plaatfm/core/client/rest/types';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
import SpaceQuota from '@/components/SpaceQuota';
import CustomComponentTarget from '@/extensions/CustomComponentTarget';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** Renders a Drive through ResourceIcon's folder branch: no image/thumbnail on Drive yet. */
function spaceAsResource(space: Drive): Resource {
    return {
        id: space.id ?? '',
        name: space.name ?? '',
        path: '/',
        type: 'folder',
        size: 0,
        mtime: '',
        permissions: '',
        favorite: false,
    };
}

/**
 * web-pkg/src/components/SideBar/Spaces/Details/SpaceDetails.vue: an image/icon
 * block over a details list. Share indicators, "Last activity", "Manager" and
 * "Size" all read fields our `Drive` type doesn't carry (spaceImageData, shares,
 * mdate, owner list, resourceContentsText) — omitted, see report. Subtitle and
 * Quota map straight onto `description` and `quota`.
 */
export default function SpaceDetails({space}: {space: Drive}) {
    return (
        <GtkBox className='p-2'>
            <GtkBox className='mb-4 aspect-[16/9] w-full items-center justify-center p-4'>
                <ResourceIcon resource={spaceAsResource(space)} size='size-14' />
            </GtkBox>

            <GtkBox>
                {space.description ? (
                    <GtkBox className='flex-row justify-between py-1.5'>
                        <GtkLabel className=''>Subtitle</GtkLabel>
                        <GtkLabel className='max-w-[60%] text-right'>{space.description}</GtkLabel>
                    </GtkBox>
                ) : null}
                {space.quota ? (
                    <GtkBox className='py-1.5'>
                        <GtkLabel className='mb-1'>Quota</GtkLabel>
                        <SpaceQuota quota={space.quota} />
                    </GtkBox>
                ) : null}

                {/* SpaceDetails.vue's table slot: extensions add their own rows here. */}
                <CustomComponentTarget extensionPoint={APP_FILES_SIDEBAR_SPACE_DETAILS_TABLE} />
            </GtkBox>
        </GtkBox>
    );
}

export const spaceDetailsPanel = {
    id: 'space-details',
    label: 'Details',
    render: (space: Drive) => <SpaceDetails space={space} />,
};
