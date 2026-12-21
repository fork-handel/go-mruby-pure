import {useState} from 'react';
import AdwDialog from '@plaatfm/ui/AdwDialog';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** A question with Cancel and a confirm button; `destructive` styles the confirm button as such. */
export default function ConfirmModal({
    message,
    confirmLabel = 'Confirm',
    destructive = false,
    onConfirm,
    onCancel,
}: {
    message: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => Promise<void>;
    onCancel: () => void;
}) {
    const [busy, setBusy] = useState(false);

    async function confirm() {
        if (busy) return;
        setBusy(true);
        try {
            await onConfirm();
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdwDialog onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 self-stretch p-4'>
                <GtkLabel>{message}</GtkLabel>
                <GtkBox className='mt-3 flex-row justify-end gap-2 self-stretch'>
                    <GtkButton accessibilityRole='button' variant='flat' onPress={onCancel}>
                        <GtkLabel>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        accessibilityRole='button'
                        variant={destructive ? 'destructive-action' : 'suggested-action'}
                        disabled={busy}
                        onPress={confirm}
                    >
                        <GtkLabel>{confirmLabel}</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
