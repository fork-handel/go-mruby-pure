import CreateUserModal, {type CreateUserValues} from '@/screens/logged_in/admin-settings/users/CreateUserModal';
import {createUser, fetchUserByUsername, fetchUsers} from '@plaatfm/core/commands/remote/user';
import {useServerUrl} from '@plaatfm/core/context/server';
import {isValid, useFormState} from '@/hooks/form_state';
import {useFormRequest} from '@/hooks/form_request';
import {validateDisplayName, validateEmail, validatePassword, validateUserName} from '@/utils/validation/user';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function CreateUser() {
    const serverUrl = useServerUrl();
    const {values, errors, set, setErrors} = useFormState<CreateUserValues>({
        username: '',
        displayName: '',
        mail: '',
        password: '',
    });
    const request = useFormRequest();
    const canSave = Object.values(values).every((value) => value.trim() !== '');

    async function submit() {
        const next = {
            username: validateUserName(values.username),
            displayName: validateDisplayName(values.displayName),
            mail: validateEmail(values.mail),
            password: validatePassword(values.password),
        };
        if (!next.username) {
            // A user that can be fetched is a user that exists.
            const {user} = await fetchUserByUsername(serverUrl, values.username);
            if (user) next.username = `User "${values.username}" already exists`;
        }
        setErrors(next);
        if (!isValid(next)) return;

        request.start();
        const {user, error} = await createUser(serverUrl, {
            onPremisesSamAccountName: values.username,
            displayName: values.displayName,
            mail: values.mail,
            passwordProfile: {password: values.password},
        });
        if (error || !user) return request.fail(error ?? 'Failed to create user');
        void fetchUsers(serverUrl);
        request.complete();
    }

    return (
        <CreateUserModal
            values={values}
            errors={errors}
            canSave={canSave}
            saving={request.saving}
            error={request.error}
            onChange={set}
            onSubmit={() => void submit()}
            onCancel={() => void navigateBack()}
        />
    );
}
