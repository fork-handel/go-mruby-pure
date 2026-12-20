import OutgoingInvitations from '@/components/logged_in/ocm/OutgoingInvitations';
import IncomingInvitations from '@/components/logged_in/ocm/IncomingInvitations';
import GtkBox from '@/components/adw/GtkBox';

export default function OcmInvitations() {
    return (
        <GtkBox className='flex-1 gap-6 p-4'>
            <OutgoingInvitations />
            <IncomingInvitations />
        </GtkBox>
    );
}
