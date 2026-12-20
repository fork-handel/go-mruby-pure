import AdwAlertDialog from '@/components/adw/AdwAlertDialog';

/**
 * Port of web-pkg/src/components/Modals/UnsavedChangesModal.vue, as the
 * AdwAlertDialog it is -- the shape GNOME's own "Save Changes?" alert takes:
 * a heading that asks, a body that explains, and Cancel / Discard / Save,
 * with discarding marked destructive because it is the one that loses work.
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
        <AdwAlertDialog
            heading='Save Changes?'
            body='Your changes were not saved. Do you want to save them?'
            closeResponse='cancel'
            onResponse={(id) => {
                if (id === 'cancel') return onCancel();
                if (id === 'discard') return onDontSave();
                onSave();
            }}
            responses={[
                {id: 'cancel', label: 'Cancel'},
                {id: 'discard', label: 'Discard', appearance: 'destructive'},
                {id: 'save', label: 'Save', appearance: 'suggested'},
            ]}
        />
    );
}
