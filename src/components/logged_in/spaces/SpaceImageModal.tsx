import AdwDialog from '@/components/adw/AdwDialog';
import {useEffect, useState} from 'react';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkPicture from '@/components/adw/GtkPicture';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Port of web-pkg/src/components/Spaces/SpaceImageModal.vue: a preview of the
 * picked image before it's uploaded as the space's image, opened from
 * actions/spaces.ts's "space-upload-image" the way CreateSpaceModal/
 * EmojiPickerModal are opened elsewhere in that file.
 *
 * Dropped versus web: the crop step (`ImageCropper.vue`'s 16:9 crop-and-drag
 * UI needs a canvas-based cropper; no such dependency here, no new
 * dependencies allowed) — the picked file uploads as-is, same as this
 * repo's previous plain-`<input>` flow, just with a preview + confirm step
 * in front of it instead of uploading immediately on pick.
 */
export default function SpaceImageModal({
    file,
    spaceName,
    onCancel,
    onConfirm,
}: {
    file: File;
    spaceName: string;
    onCancel: () => void;
    onConfirm: (file: File) => Promise<void>;
}) {
    const [previewUri, setPreviewUri] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const uri = URL.createObjectURL(file);
        setPreviewUri(uri);
        return () => URL.revokeObjectURL(uri);
    }, [file]);

    async function confirm() {
        if (busy) return;
        setBusy(true);
        try {
            await onConfirm(file);
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdwDialog title='Space Image' onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 self-stretch p-4'>
                <GtkLabel className='mb-2'>Set image for »{spaceName}«</GtkLabel>

                <GtkBox className='aspect-[16/9] w-full items-center justify-center overflow-hidden'>
                    {previewUri ? (
                        <GtkPicture source={{uri: previewUri}} className='h-full w-full' resizeMode='cover' />
                    ) : (
                        <AdwSpinner />
                    )}
                </GtkBox>

                <GtkBox className='mt-3 flex-row justify-end gap-2'>
                    <GtkButton accessibilityRole='button' variant='flat' onPress={onCancel}>
                        <GtkLabel>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        accessibilityRole='button'
                        variant='suggested-action'
                        disabled={busy || !previewUri}
                        onPress={confirm}
                    >
                        {busy ? <AdwSpinner size='small' /> : <GtkLabel>Confirm</GtkLabel>}
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
