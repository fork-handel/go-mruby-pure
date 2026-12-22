import AdwDialog from '@plaatfm/ui/AdwDialog';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Port of web-pkg/src/components/Modals/EmojiPickerModal.vue (used e.g. to
 * pick a space icon).
 *
 * Web renders `oc-emoji-picker`, a full searchable emoji picker. There is no
 * such library here (no new dependencies), so this is a plain grid of a
 * fixed emoji set — swap the grid for a real picker component later without
 * changing the `onConfirm` contract.
 */
const EMOJI = [
    '📁',
    '📂',
    '🗂️',
    '📄',
    '📝',
    '📷',
    '🎨',
    '🎬',
    '🎵',
    '📊',
    '📈',
    '💼',
    '🏠',
    '🏢',
    '🚀',
    '⭐',
    '❤️',
    '✅',
    '🔒',
    '🔑',
    '📌',
    '🏷️',
    '💡',
    '🔧',
    '📦',
    '🌍',
    '☀️',
    '🌙',
    '🔥',
    '💧',
];

export default function EmojiPickerModal({
    onConfirm,
    onCancel,
}: {
    onConfirm: (emoji: string) => void;
    onCancel: () => void;
}) {
    return (
        <AdwDialog title='Pick an Icon' onClose={onCancel} contentWidth={320}>
            <GtkBox className='gap-3 self-stretch p-4'>
                <GtkScrolledWindow>
                    <GtkBox className='flex-row flex-wrap gap-1'>
                        {EMOJI.map((emoji) => (
                            <GtkButton
                                key={emoji}
                                onPress={() => onConfirm(emoji)}
                                className='size-10 items-center justify-center'
                            >
                                <GtkLabel className=''>{emoji}</GtkLabel>
                            </GtkButton>
                        ))}
                    </GtkBox>
                </GtkScrolledWindow>
            </GtkBox>
        </AdwDialog>
    );
}
