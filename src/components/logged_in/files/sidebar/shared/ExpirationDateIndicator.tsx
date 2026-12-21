import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * web-app-files/src/components/SideBar/Shares/ExpirationDateIndicator.vue: a
 * calendar icon with the expiration date as its tooltip. RN has no hover
 * tooltip, so the date is rendered inline as small text instead.
 */
export default function ExpirationDateIndicator({expirationDateTime}: {expirationDateTime: string}) {
    const date = new Date(expirationDateTime);
    const label = `Expires ${date.toLocaleDateString()}`;

    return (
        <GtkBox accessibilityLabel={label} className='flex-row items-center gap-1 p-1'>
            <GtkImage name='calendar' className='' />
            <GtkLabel className=''>{date.toLocaleDateString()}</GtkLabel>
        </GtkBox>
    );
}
