import type {Drive} from '@plaatfm/core/client/rest/types';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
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
 * web-app-files/src/components/Spaces/SpaceHeader.vue: a 180x100 image/icon
 * beside the space name and description. The Vue original also has a context
 * menu button, a member-count button and a collapsible markdown readme —
 * all read data (`spaceImageData`, member counts, `spaceReadmeData`) our
 * `Drive` type doesn't carry, so they're omitted here (see report).
 */
export default function SpaceHeader({space}: {space: Drive}) {
    return (
        <GtkBox className='flex-row items-start py-4'>
            <GtkBox className='mr-6 h-[100px] w-[180px] shrink-0 items-center justify-center'>
                <ResourceIcon resource={spaceAsResource(space)} size='size-14' />
            </GtkBox>
            <GtkBox className='min-w-0 flex-1'>
                <GtkLabel className='my-1'>{space.name}</GtkLabel>
                {space.description ? <GtkLabel className='mt-0'>{space.description}</GtkLabel> : null}
            </GtkBox>
        </GtkBox>
    );
}
