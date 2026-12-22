import {useEffect} from 'react';
import UnsavedChangesModal from '@/screens/logged_in/modals/UnsavedChangesModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@plaatfm/core/utils/dialogs_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function UnsavedChanges() {
    const {dialogRequestId} = usePropsFromParams<{dialogRequestId?: number}>();

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    const settle = (value: string | null) => {
        settleDialogRoute(dialogRequestId, value);
        void navigateBack();
    };

    return (
        <UnsavedChangesModal
            onCancel={() => settle(null)}
            onDontSave={() => settle('discard')}
            onSave={() => settle('save')}
        />
    );
}
