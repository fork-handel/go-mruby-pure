import {useEffect} from 'react';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import PickerDialog from '@/components/dialogs/PickerDialog';
import ImageCropper from '@/components/ImageCropper';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@plaatfm/core/utils/dialogs_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';

/**
 * Avatar preview/remove dialog. Settles with the image URL ('preview'),
 * 'remove', or null on dismissal; the opener (AvatarUpload) acts on it.
 */
export default function AvatarDialog() {
    const {mode, imageUrl, dialogRequestId} = usePropsFromParams<{
        mode: string;
        imageUrl?: string;
        dialogRequestId?: number;
    }>();

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    const settle = (value: unknown) => {
        settleDialogRoute(dialogRequestId, value);
        void navigateBack();
    };

    if (mode === 'remove') {
        return (
            <ConfirmDialog
                heading='Remove profile picture?'
                body='Are you sure you want to remove your profile picture?'
                confirmLabel='Remove'
                destructive
                onSubmit={() => settle('remove')}
                onCancel={() => settle(null)}
            />
        );
    }

    return (
        <PickerDialog
            title='Preview your new profile picture'
            width={448}
            confirmLabel='Use full image'
            onSubmit={() => settle(imageUrl ?? null)}
            onCancel={() => settle(null)}
        >
            <ImageCropper imageUrl={imageUrl ?? ''} aspectRatio={1} roundedSelection />
        </PickerDialog>
    );
}
