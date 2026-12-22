import FormDialog from '@/components/dialogs/FormDialog';

/** A question with Cancel and a confirm button; `destructive` styles the confirm button as such. */
export default function ConfirmDialog({
    heading,
    body,
    confirmLabel = 'Confirm',
    destructive = false,
    saving = false,
    error,
    onSubmit,
    onCancel,
}: {
    heading: string;
    body?: string;
    confirmLabel?: string;
    destructive?: boolean;
    saving?: boolean;
    error?: string;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    return (
        <FormDialog
            heading={heading}
            body={body}
            confirmLabel={confirmLabel}
            destructive={destructive}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        />
    );
}
