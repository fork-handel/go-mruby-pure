import AdwDialog from '@/components/adw/AdwDialog';
import EmojiPicker from '@/lib/editor/components/EmojiPicker';

/** React port of web-pkg/src/components/Modals/EmojiPickerModal.vue. */
export default function EmojiPickerModal({
    onConfirm,
    onCancel,
}: {
    onConfirm: (emoji: string) => void;
    onCancel?: () => void;
}) {
    return (
        <AdwDialog title='Insert emoji' onClose={onCancel ?? (() => {})} contentWidth={360}>
            <EmojiPicker onEmojiSelect={onConfirm} />
        </AdwDialog>
    );
}
