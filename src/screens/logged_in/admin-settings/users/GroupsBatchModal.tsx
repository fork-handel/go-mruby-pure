import FormDialog from '@/components/dialogs/FormDialog';
import GroupSelect from '@/screens/logged_in/admin-settings/users/GroupSelect';
import type {Group} from '@plaatfm/core/client/rest/types';

/** Add the selected users to groups, or remove them (AddToGroupsModal.vue / RemoveFromGroupsModal.vue). */
export default function GroupsBatchModal({
    heading,
    confirmLabel,
    groups,
    selected,
    saving,
    error,
    onSelect,
    onSubmit,
    onCancel,
}: {
    heading: string;
    confirmLabel: string;
    groups: Group[];
    selected: Group[];
    saving: boolean;
    error: string;
    onSelect: (groups: Group[]) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    return (
        <FormDialog
            heading={heading}
            confirmLabel={confirmLabel}
            canSave={selected.length > 0}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <GroupSelect selectedGroups={selected} groupOptions={groups} onSelectedOptionChange={onSelect} />
        </FormDialog>
    );
}
