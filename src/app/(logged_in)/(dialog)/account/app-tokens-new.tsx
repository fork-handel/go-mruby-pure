import {useState} from 'react';
import AppTokenModal, {type AppTokenValues, type CreatedAppToken} from '@/screens/logged_in/account/AppTokenModal';
import {createAppToken} from '@plaatfm/core/commands/remote/app_token';
import {useServerUrl} from '@plaatfm/core/context/server';
import {isValid, useFormState} from '@/hooks/form_state';
import {useFormRequest} from '@/hooks/form_request';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {validateRequired} from '@/utils/validation/resource';

function expiryDuration(expiresAt: Date) {
    const hours = Math.max(1, Math.ceil((expiresAt.getTime() - Date.now()) / 3_600_000));
    return `${hours}h`;
}

export default function CreateAppToken() {
    const serverUrl = useServerUrl();
    const {values, errors, set, setErrors} = useFormState<AppTokenValues>({note: '', expiry: ''});
    const [created, setCreated] = useState<CreatedAppToken | null>(null);
    const request = useFormRequest();

    async function submit() {
        const expiresAt = new Date(values.expiry);
        const next = {
            note: validateRequired(values.note, 'The note'),
            expiry: Number.isNaN(expiresAt.getTime()) ? 'Enter a date as YYYY-MM-DD' : undefined,
        };
        setErrors(next);
        if (!isValid(next)) return;

        request.start();
        const {token, error} = await createAppToken(serverUrl, values.note.trim(), expiryDuration(expiresAt));
        if (error || !token) return request.fail(error ?? 'Could not create the app token.');
        setCreated({token: token.token, expiresAt: token.expiration_date});
        request.finish();
    }

    return (
        <AppTokenModal
            values={values}
            errors={errors}
            created={created}
            canSave={values.note.trim() !== '' && values.expiry.trim() !== ''}
            saving={request.saving}
            error={request.error}
            onChange={set}
            onSubmit={() => void submit()}
            onCancel={() => void navigateBack()}
        />
    );
}
