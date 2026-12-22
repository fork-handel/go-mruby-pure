import type {Resource} from '@plaatfm/core/client/rest/webdav';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
import ResourceName from '@/screens/logged_in/files/ResourceName';
import GtkBox from '@plaatfm/ui/GtkBox';

/**
 * web-pkg/src/components/SideBar/Files/FileInfo.vue: the sidebar header row —
 * icon + name. SideBar.tsx already renders an equivalent header itself, so
 * this is the standalone version for reuse where a panel wants its own header
 * (e.g. above FileDetails' content, matching web's layout).
 */
export default function FileInfo({resource}: {resource: Resource}) {
    return (
        <GtkBox className='ml-2 min-w-0 flex-row items-center justify-between'>
            <GtkBox className='min-w-0 flex-row items-center'>
                <ResourceIcon resource={resource} />
                <GtkBox className='ml-2 min-w-0'>
                    <ResourceName resource={resource} />
                </GtkBox>
            </GtkBox>
        </GtkBox>
    );
}
