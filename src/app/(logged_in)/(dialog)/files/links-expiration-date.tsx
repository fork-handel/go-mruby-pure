import {useEffect} from 'react';
import DatePickerModal from '@/components/logged_in/modals/DatePickerModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@/store/dialogs_store';
import {navigateBack} from '@/utils/navigation';

export default function ExpirationDate() {
    const {currentDate, minDate, dialogRequestId} = usePropsFromParams<{
        currentDate?: string;
        minDate?: string;
        dialogRequestId?: number;
    }>();

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    const settle = (value: string | null) => {
        settleDialogRoute(dialogRequestId, value);
        void navigateBack();
    };

    return (
        <DatePickerModal
            currentDate={currentDate}
            minDate={minDate}
            onConfirm={(date) => settle(date)}
            onCancel={() => settle(null)}
        />
    );
}
