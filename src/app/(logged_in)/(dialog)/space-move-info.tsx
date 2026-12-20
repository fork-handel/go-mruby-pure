import {useEffect} from 'react';
import SpaceMoveInfoModal from '@/components/logged_in/modals/SpaceMoveInfoModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@/store/dialogs_store';
import {navigateBack} from '@/utils/navigation';

export default function SpaceMoveInfo() {
    const {dialogRequestId} = usePropsFromParams<{dialogRequestId?: number}>();

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    const settle = (value: string | null) => {
        settleDialogRoute(dialogRequestId, value);
        void navigateBack();
    };

    return <SpaceMoveInfoModal onCancel={() => settle(null)} onCopy={() => settle('copy')} />;
}
