import type {User} from '@plaatfm/core/client/rest/types';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** UserInfoBox.vue. */
export default function UserInfoBox({user}: {user: User}) {
    return (
        <GtkBox className='mb-6 items-center'>
            <AdwAvatar name={user.displayName} size={80} />
            <GtkLabel className='mt-4'>{user.onPremisesSamAccountName}</GtkLabel>
            <GtkLabel className=''>{user.displayName}</GtkLabel>
        </GtkBox>
    );
}
