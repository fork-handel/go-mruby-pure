import type {ReactNode} from 'react';
import AdwDialog from '@plaatfm/ui/AdwDialog';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * The dialog for content that needs room: a list, a grid, a preview. An AdwDialog with a title and
 * a close button; give it `onSubmit` and it adds the one footer every dialog shares, Cancel and a
 * suggested confirm button. Leave `onSubmit` off when picking an item is itself the answer.
 */
export default function PickerDialog({
    title,
    width = 360,
    children,
    confirmLabel = 'Confirm',
    canSave = true,
    saving = false,
    error,
    onSubmit,
    onCancel,
}: {
    title: string;
    width?: number;
    children: ReactNode;
    confirmLabel?: string;
    canSave?: boolean;
    saving?: boolean;
    error?: string;
    /** Adds the Cancel / confirm footer; leave off when picking an item is itself the answer. */
    onSubmit?: () => void;
    onCancel: () => void;
}) {
    return (
        <AdwDialog title={title} onClose={onCancel} contentWidth={width}>
            <GtkBox className='gap-3 self-stretch p-4'>
                {children}
                {error ? (
                    <GtkLabel testID='Error' className='text-[12.5px] text-destructive-color'>
                        {error}
                    </GtkLabel>
                ) : null}
                {onSubmit ? (
                    <GtkBox className='flex-row justify-end gap-2 self-stretch'>
                        <GtkButton accessibilityRole='button' variant='flat' onPress={onCancel}>
                            <GtkLabel>Cancel</GtkLabel>
                        </GtkButton>
                        <GtkButton
                            accessibilityRole='button'
                            testID={confirmLabel}
                            variant='suggested-action'
                            disabled={!canSave || saving}
                            onPress={onSubmit}
                        >
                            <GtkLabel>{confirmLabel}</GtkLabel>
                        </GtkButton>
                    </GtkBox>
                ) : null}
            </GtkBox>
        </AdwDialog>
    );
}
