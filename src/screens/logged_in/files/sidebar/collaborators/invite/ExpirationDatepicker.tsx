import {Screens} from '@plaatfm/core/constants';
import {openDialogRoute} from '@plaatfm/core/utils/dialogs_store';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * web-app-files/src/components/SideBar/Shares/Collaborators/InviteCollaborator/ExpirationDatepicker.vue:
 * opens web's DatePickerModal. Now wired to DatePickerModal.tsx — this app's
 * plain `YYYY-MM-DD` text-input port of `oc-datepicker` (see that modal's own
 * header comment for why there's no calendar widget). Shared by the invite
 * form and both EditDropdown.tsx files (collaborators + links), so wiring it
 * once here covers all three.
 */
export default function ExpirationDatepicker({
    currentExpirationDate,
    onChange,
}: {
    currentExpirationDate?: string | null;
    onChange: (expirationDateTime: string | null) => void;
}) {
    async function open() {
        const date = await openDialogRoute<string>(Screens.EXPIRATION_DATE, {
            currentDate: currentExpirationDate ? currentExpirationDate.slice(0, 10) : undefined,
            minDate: new Date().toISOString().slice(0, 10),
        });
        if (date) onChange(new Date(`${date}T00:00:00`).toISOString());
    }

    return (
        <GtkBox className='gap-1 px-2 py-1'>
            <GtkButton onPress={open} className='flex-row items-center justify-between border px-3 py-2'>
                <GtkLabel className=''>
                    {currentExpirationDate
                        ? `Expires ${new Date(currentExpirationDate).toLocaleDateString()}`
                        : 'Set expiration date'}
                </GtkLabel>
            </GtkButton>
            {currentExpirationDate ? (
                <GtkButton onPress={() => onChange(null)}>
                    <GtkLabel className=''>Remove expiration date</GtkLabel>
                </GtkButton>
            ) : null}
        </GtkBox>
    );
}
