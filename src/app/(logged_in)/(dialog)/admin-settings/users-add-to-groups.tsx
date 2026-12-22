import GroupsBatchModal from '@/screens/logged_in/admin-settings/users/GroupsBatchModal';
import UsersBatchDialog, {type UsersBatchData} from '@/screens/logged_in/admin-settings/users/UsersBatchDialog';
import {useGroupMembershipForm} from '@/hooks/group_membership_form';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@plaatfm/core/utils/navigation';

function AddToGroupsForm({users, groups}: UsersBatchData) {
    const form = useGroupMembershipForm('add', users, groups);
    return (
        <GroupsBatchModal
            heading='Add to groups'
            confirmLabel='Add'
            groups={form.available}
            selected={form.selected}
            saving={form.saving}
            error={form.error}
            onSelect={form.setSelected}
            onSubmit={() => void form.submit()}
            onCancel={() => void navigateBack()}
        />
    );
}

export default function AddToGroups() {
    const {userIds} = usePropsFromParams<{userIds: string[]}>();
    return <UsersBatchDialog userIds={userIds ?? []}>{(data) => <AddToGroupsForm {...data} />}</UsersBatchDialog>;
}
