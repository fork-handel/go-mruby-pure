import {useEffect} from 'react';
import AdwAlertDialog from '@/components/adw/AdwAlertDialog';
import AdwDialog from '@/components/adw/AdwDialog';
import ImageCropper from '@/components/ImageCropper';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@/store/dialogs_store';
import {navigateBack} from '@/utils/navigation';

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
            <AdwAlertDialog
                heading='Remove profile picture'
                body='Are you sure you want to remove your profile picture?'
                closeResponse='cancel'
                onResponse={(id) => settle(id === 'remove' ? 'remove' : null)}
                responses={[
                    {id: 'cancel', label: 'Cancel'},
                    {id: 'remove', label: 'Remove', appearance: 'destructive'},
                ]}
            />
        );
    }

    return (
        <AdwDialog title='Preview your new profile picture' onClose={() => settle(null)} contentWidth={448}>
            <GtkBox className='gap-3 p-4'>
                <ImageCropper imageUrl={imageUrl ?? ''} aspectRatio={1} roundedSelection />
                <GtkBox className='mt-4 flex-row justify-end gap-2'>
                    <GtkButton
                        accessibilityRole='button'
                        accessibilityLabel='Cancel'
                        variant='flat'
                        onPress={() => settle(null)}
                        className='px-3 py-2'
                    >
                        <GtkLabel className=''>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        accessibilityRole='button'
                        accessibilityLabel='Use full image'
                        variant='suggested-action'
                        onPress={() => settle(imageUrl ?? null)}
                        className='px-3 py-2'
                    >
                        <GtkLabel className=''>Use full image</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
