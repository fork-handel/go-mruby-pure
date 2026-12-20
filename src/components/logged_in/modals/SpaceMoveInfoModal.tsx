import AdwDialog from '@/components/adw/AdwDialog';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Port of web-pkg/src/components/Modals/SpaceMoveInfoModal.vue: shown when a
 * move would cross spaces (not supported server-side) — offers a copy
 * instead.
 *
 * Web's body is just this text; the confirm/cancel buttons come from the
 * `oc-modal` the call site configures (`useModals().dispatchModal`). Since
 * modals here are plain, self-contained components (see the note in
 * app/dialog.tsx), the buttons are added directly.
 */
export default function SpaceMoveInfoModal({onCopy, onCancel}: {onCopy: () => void; onCancel: () => void}) {
    return (
        <AdwDialog title='Move Between Spaces' onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 self-stretch p-4'>
                <GtkLabel className='mb-2'>
                    Moving files from one space to another is not possible. Do you want to copy instead?
                </GtkLabel>
                <GtkLabel>Note: Links and shares of the original file are not copied.</GtkLabel>
                <GtkBox className='mt-4 flex-row justify-end gap-2'>
                    <GtkButton variant='flat' onPress={onCancel}>
                        <GtkLabel>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton variant='suggested-action' onPress={onCopy}>
                        <GtkLabel>Copy</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
