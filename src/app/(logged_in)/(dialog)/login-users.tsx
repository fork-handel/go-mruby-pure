import UsersBatchDialog from '@/extensions/admin-settings/components/users/UsersBatchDialog';
import {usePropsFromParams} from '@/hooks/props_from_params';

export default function LoginUsers() {
    const {userIds} = usePropsFromParams<{userIds: string[]}>();
    return <UsersBatchDialog kind='login' userIds={userIds ?? []} />;
}
