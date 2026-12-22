import type {Candidate} from '@/components/logged_in/files/sidebar/collaborators/invite/InviteCollaboratorForm';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * web-app-files/src/components/SideBar/Shares/Collaborators/InviteCollaborator/RecipientContainer.vue:
 * a chip for one selected recipient in the invite form, with a remove button.
 */
export default function RecipientContainer({
    recipient,
    onDeselect,
}: {
    recipient: Candidate;
    onDeselect: (recipient: Candidate) => void;
}) {
    return (
        <GtkBox className='mb-1 mr-1 flex-row items-center gap-1 px-2 py-1'>
            {recipient.type === 'group' ? <GtkImage name='users' size={12} className='' /> : null}
            <GtkLabel className=''>{recipient.displayName}</GtkLabel>
            <GtkButton
                onPress={() => onDeselect(recipient)}
                accessibilityLabel={`Deselect ${recipient.displayName}`}
                hitSlop={6}
            >
                <GtkImage name='x' className='' />
            </GtkButton>
        </GtkBox>
    );
}
