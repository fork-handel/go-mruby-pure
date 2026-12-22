import {useEffect} from 'react';
import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {useNameForm} from '@/hooks/name_form';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@plaatfm/core/utils/dialogs_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {validateDate} from '@/utils/validation/date';

export default function ExpirationDate() {
    const {currentDate, minDate, dialogRequestId} = usePropsFromParams<{
        currentDate?: string;
        minDate?: string;
        dialogRequestId?: number;
    }>();
    const form = useNameForm(currentDate ?? '', (value) => validateDate(value, minDate));

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    const settle = (value: string | null) => {
        settleDialogRoute(dialogRequestId, value);
        void navigateBack();
    };

    return (
        <FileNameModal
            heading='Pick a date'
            label='Expiration date'
            placeholder='YYYY-MM-DD'
            confirmLabel='Confirm'
            name={form.name}
            fieldError={form.fieldError}
            canSave={form.canSave}
            saving={false}
            error=''
            onChange={form.setName}
            onSubmit={() => form.check() && settle(form.name)}
            onCancel={() => settle(null)}
        />
    );
}
