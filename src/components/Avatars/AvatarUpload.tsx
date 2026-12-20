import {useState} from 'react';
import GtkEntry from '@/components/adw/GtkEntry';
import AdwAvatar from '@/components/adw/AdwAvatar';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';
import {Screens} from '@/constants';
import {openDialogRoute} from '@/store/dialogs_store';

/**
 * Port of web-pkg/src/components/Avatars/AvatarUpload.vue: upload/remove the
 * signed-in user's profile picture, with a crop step in between.
 *
 * Web opens a native `<input type=file>`, reads it into an object URL, crops
 * it via ImageCropper, then PATCHes the graph photo endpoint. There is no
 * image-picker library here (no new dependencies) and no avatar API wired up
 * yet, so picking a file is a plain text input for an image URI/URL as a
 * stand-in, and `onConfirm`/`onRemove` are callbacks for the caller to hook
 * up once the graph photo endpoints exist on native.
 */
export default function AvatarUpload({
    userId,
    userName,
    hasAvatar,
    onConfirm,
    onRemove,
}: {
    userId: string;
    userName: string;
    hasAvatar: boolean;
    /** Called with the (uncropped — see ImageCropper.tsx) image URI once "Set" is pressed. */
    onConfirm: (imageUrl: string) => void;
    onRemove: () => void;
}) {
    const [imageUrl, setImageUrl] = useState('');

    void userId;

    return (
        <GtkBox className='items-center'>
            <AdwAvatar name={userName} size={128} />

            <GtkEntry
                value={imageUrl}
                onChangeText={setImageUrl}
                placeholder='Image URL'
                accessibilityLabel='Image URL'
                autoCapitalize='none'
                className='mt-4 w-full border px-3 py-2'
            />

            <GtkBox className='mt-3 flex-row gap-2'>
                <GtkButton
                    accessibilityRole='button'
                    accessibilityLabel='Upload'
                    disabled={!imageUrl.trim()}
                    onPress={async () => {
                        const picked = await openDialogRoute<string>(Screens.AVATAR_DIALOG, {
                            mode: 'preview',
                            imageUrl,
                        });
                        if (picked) onConfirm(picked);
                    }}
                    className='rounded-md px-3 py-2'
                >
                    <GtkLabel className=''>Upload</GtkLabel>
                </GtkButton>
                {hasAvatar ? (
                    <GtkButton
                        accessibilityRole='button'
                        accessibilityLabel='Remove'
                        onPress={async () => {
                            const result = await openDialogRoute<string>(Screens.AVATAR_DIALOG, {mode: 'remove'});
                            if (result === 'remove') onRemove();
                        }}
                        className='border px-3 py-2'
                    >
                        <GtkLabel className=''>Remove</GtkLabel>
                    </GtkButton>
                ) : null}
            </GtkBox>
        </GtkBox>
    );
}
