import type {Drive} from '@/api/rest/types';
import type {Resource} from '@/api/rest/webdav';
import ResourceIcon from '@/extensions/files/components/ResourceIcon';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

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

/** web-pkg/src/components/SideBar/Spaces/SpaceInfo.vue: icon + name, shown above the sidebar tabs. */
export default function SpaceInfo({space}: {space: Drive | null}) {
    if (!space) return null;

    return (
        <GtkBox className='ml-2 min-w-0 flex-1 flex-row items-center'>
            <ResourceIcon resource={spaceAsResource(space)} size='size-4' />
            <GtkLabel numberOfLines={1} className='ml-2 min-w-0 flex-1'>
                {space.name}
            </GtkLabel>
        </GtkBox>
    );
}
