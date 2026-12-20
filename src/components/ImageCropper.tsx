import GtkPicture from '@/components/adw/GtkPicture';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

/**
 * Port of web-pkg/src/components/ImageCropper.vue.
 *
 * Web wraps cropperjs's `<cropper-canvas>` web components for a draggable,
 * resizable crop selection with keyboard nudging. There is no RN cropper
 * library available (adding one is out of scope — no new dependencies), so
 * this is a non-interactive shell: it shows the image behind a selection
 * frame sized by `aspectRatio` purely for preview, and does not actually
 * crop. `onConfirm` in AvatarUpload.tsx currently gets back the original
 * image URI unmodified — wire in a real crop (a native image-manipulation
 * lib, or a WebView running cropperjs) to make the frame do anything.
 */
export default function ImageCropper({
    imageUrl,
    aspectRatio = 16 / 9,
    height = 300,
    roundedSelection = false,
}: {
    imageUrl: string;
    aspectRatio?: number;
    height?: number;
    roundedSelection?: boolean;
}) {
    // 80% coverage, centered — mirrors the web default's initial-coverage.
    const frameHeight = height * 0.8;
    const frameWidth = Math.min(frameHeight * aspectRatio, height * 4);

    return (
        <GtkBox>
            <GtkBox style={{height}} className='items-center justify-center overflow-hidden'>
                <GtkPicture source={{uri: imageUrl}} style={{width: '100%', height: '100%'}} resizeMode='contain' />
                <GtkBox
                    pointerEvents='none'
                    style={{
                        position: 'absolute',
                        width: frameWidth,
                        height: frameHeight,
                        borderRadius: roundedSelection ? frameHeight / 2 : 0,
                    }}
                    className='border-2'
                />
            </GtkBox>
            <GtkBox className='mt-1 flex-row items-center'>
                <GtkLabel className=''>Preview only — drag-to-crop is not available on this platform yet.</GtkLabel>
            </GtkBox>
        </GtkBox>
    );
}
