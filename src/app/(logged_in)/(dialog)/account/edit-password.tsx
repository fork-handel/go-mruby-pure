import EditPasswordModal, {type EditPasswordValues} from '@/screens/logged_in/account/EditPasswordModal';
import {changeOwnPassword} from '@plaatfm/core/commands/remote/user';
import {useServerUrl} from '@plaatfm/core/context/server';
import {isValid, useFormState} from '@/hooks/form_state';
import {useFormRequest} from '@/hooks/form_request';
import {validateNewPassword} from '@/utils/validation/user';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function EditPassword() {
    const serverUrl = useServerUrl();
    const {values, errors, set, setErrors} = useFormState<EditPasswordValues>({current: '', next: '', repeated: ''});
    const request = useFormRequest();
    const canSave = Object.values(values).every((value) => value.trim() !== '');

    async function submit() {
        const found = validateNewPassword(values.current, values.next, values.repeated);
        const next = {next: found.newPassword, repeated: found.repeated};
        setErrors(next);
        if (!isValid(next)) return;

        request.start();
        const {error} = await changeOwnPassword(serverUrl, values.current.trim(), values.next.trim());
        if (error) return request.fail(error);
        request.complete('Password changed');
    }

    return (
        <EditPasswordModal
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
