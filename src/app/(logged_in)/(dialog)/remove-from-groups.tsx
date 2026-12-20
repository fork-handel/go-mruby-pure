import UsersBatchDialog from '@/extensions/admin-settings/components/users/UsersBatchDialog';
import {usePropsFromParams} from '@/hooks/props_from_params';

export default function RemoveFromGroups() {
    const {userIds} = usePropsFromParams<{userIds: string[]}>();
    return <UsersBatchDialog kind='remove' userIds={userIds ?? []} />;
}
