import {useState} from 'react';
import LoginModal, {type LoginChoice} from '@/screens/logged_in/admin-settings/users/LoginModal';
import UsersBatchDialog, {type UsersBatchData} from '@/screens/logged_in/admin-settings/users/UsersBatchDialog';
import {fetchUsers, updateUser} from '@plaatfm/core/commands/remote/user';
import {useServerUrl} from '@plaatfm/core/context/server';
import {useFormRequest} from '@/hooks/form_request';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@plaatfm/core/utils/navigation';

function LoginUsersForm({users, currentUserId}: UsersBatchData) {
    const serverUrl = useServerUrl();
    const allAllowed = users.every((u) => u.accountEnabled !== false);
    const allForbidden = users.every((u) => u.accountEnabled === false);
    const [choice, setChoice] = useState<LoginChoice>(allAllowed ? 'allowed' : allForbidden ? 'forbidden' : 'mixed');
    const request = useFormRequest();

    async function submit() {
        request.start();
        // A user cannot lock themselves out.
        const affected = users.filter((u) => u.id !== currentUserId);
        const results = await Promise.all(
            affected.map((u) => updateUser(serverUrl, u.id!, {accountEnabled: choice === 'allowed'})),
        );
        const failed = results.find((result) => result.error);
        void fetchUsers(serverUrl);
        if (failed) return request.fail(failed.error);
        request.complete();
    }

    return (
        <LoginModal
            choice={choice}
            ownUserSelected={users.some((u) => u.id === currentUserId)}
            saving={request.saving}
            error={request.error}
            onChange={setChoice}
            onSubmit={() => void submit()}
            onCancel={() => void navigateBack()}
        />
    );
}

export default function LoginUsers() {
    const {userIds} = usePropsFromParams<{userIds: string[]}>();
    return <UsersBatchDialog userIds={userIds ?? []}>{(data) => <LoginUsersForm {...data} />}</UsersBatchDialog>;
}
