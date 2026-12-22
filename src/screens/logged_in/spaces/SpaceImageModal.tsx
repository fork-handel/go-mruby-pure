import {useEffect, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkPicture from '@plaatfm/ui/GtkPicture';
import FormDialog from '@/components/dialogs/FormDialog';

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
    saving,
    error,
    onSubmit,
    onCancel,
}: {
    file: File;
    spaceName: string;
    saving: boolean;
    error: string;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    const [previewUri, setPreviewUri] = useState<string | null>(null);

    useEffect(() => {
        const uri = URL.createObjectURL(file);
        setPreviewUri(uri);
        return () => URL.revokeObjectURL(uri);
    }, [file]);

    return (
        <FormDialog
            heading='Space image'
            body={`Set image for »${spaceName}«`}
            confirmLabel='Confirm'
            canSave={!!previewUri}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <GtkBox className='aspect-[16/9] w-full items-center justify-center overflow-hidden'>
                {previewUri ? (
                    <GtkPicture source={{uri: previewUri}} className='h-full w-full' resizeMode='cover' />
                ) : (
                    <AdwSpinner />
                )}
            </GtkBox>
        </FormDialog>
    );
}
