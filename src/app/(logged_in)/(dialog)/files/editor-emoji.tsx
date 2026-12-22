import {useEffect} from 'react';
import EmojiPickerModal from '@/screens/logged_in/modals/EmojiPickerModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@plaatfm/core/utils/dialogs_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function EditorEmoji() {
    const {dialogRequestId} = usePropsFromParams<{dialogRequestId?: number}>();

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    const settle = (value: string | null) => {
        settleDialogRoute(dialogRequestId, value);
        void navigateBack();
    };

    return <EmojiPickerModal onSelect={(emoji) => settle(emoji)} onCancel={() => settle(null)} />;
}
