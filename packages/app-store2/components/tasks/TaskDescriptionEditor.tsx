import GtkEntry from '@plaatfm/ui/GtkEntry';

/** Description editor (Planify Widgets/EditableTextView + MarkdownEditor): a multi-line first cut over GtkEntry; rich editing lands with the detail pane. */
export function TaskDescriptionEditor({
    value,
    onChangeText,
    onSubmitEditing,
}: {
    value: string;
    onChangeText?: (text: string) => void;
    onSubmitEditing?: () => void;
}) {
    return (
        <GtkEntry
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={onSubmitEditing}
            placeholder='Description…'
            accessibilityLabel='Description'
        />
    );
}
