import type {Group} from '@plaatfm/core/client/rest/types';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** Groups/SideBar/GroupInfoBox.vue: avatar + group name header, used by DetailsPanel. */
export default function GroupInfoBox({group}: {group: Group}) {
    return (
        <GtkBox className='mb-4 min-w-0 flex-row items-center'>
            <GtkBox className='mr-3'>
                <AdwAvatar name={group.displayName ?? ''} size={40} />
            </GtkBox>
            <GtkLabel numberOfLines={1} className='min-w-0 flex-1'>
                {group.displayName ?? ''}
            </GtkLabel>
        </GtkBox>
    );
}
