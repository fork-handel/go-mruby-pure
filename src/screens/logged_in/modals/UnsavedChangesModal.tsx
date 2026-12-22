import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Port of web-pkg/src/components/Modals/UnsavedChangesModal.vue, in the shape GNOME's own "Save
 * Changes?" alert takes: Cancel / Discard / Save, with discarding marked destructive because it is
 * the one that loses work.
 */
export default function UnsavedChangesModal({
    onCancel,
    onDontSave,
    onSave,
}: {
    onCancel: () => void;
    onDontSave: () => void;
    onSave: () => void;
}) {
    return (
        <FormDialog
            heading='Save changes?'
            body='Your changes were not saved. Do you want to save them?'
            confirmLabel='Save'
            alternates={[{label: 'Discard', destructive: true, onPress: onDontSave}]}
            onSubmit={onSave}
            onCancel={onCancel}
        />
    );
}
