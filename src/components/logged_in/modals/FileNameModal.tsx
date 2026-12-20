import AdwDialog from '@/components/adw/AdwDialog';
import {useState} from 'react';
import GtkEntry from '@/components/adw/GtkEntry';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Ported from web-app-external/src/components/FileNameModal.vue — the "new
 * file name" prompt used when creating a file from an external app template.
 * Drops the web-pkg `Modal` chrome/`useIsResourceNameValid` composable and
 * the duplicate-name lookup against the parent folder (`webdav.listFiles`) —
 * validation is surfaced as a plain `validate` callback the caller wires up
 * however it likes (e.g. against a resource list it already has), and
 * duplicate-suffix resolution isn't ported since there's no equivalent util
 * available outside web-client.
 *
 * `FileNameField` below is the input+validation piece on its own, without the
 * `Modal`/Cancel-Confirm chrome — for a caller that already owns a modal and
 * a submit button of its own (LocationPickerModal.tsx's save-as file-name
 * step). `FileNameModal` wraps it for callers that want the whole prompt
 * (CreateFolderModal.tsx, configured with a folder-name validator).
 */
export function FileNameField({
    label = 'File name',
    name,
    onChangeText,
    errorMessage,
    onSubmitEditing,
}: {
    label?: string;
    name: string;
    onChangeText: (name: string) => void;
    errorMessage?: string;
    onSubmitEditing?: () => void;
}) {
    return (
        <GtkBox className='gap-1.5 self-stretch'>
            <GtkLabel className='text-[13.5px] opacity-[var(--dim-opacity)]'>{label}</GtkLabel>
            <GtkEntry
                value={name}
                onChangeText={onChangeText}
                onSubmitEditing={onSubmitEditing}
                autoFocus
                accessibilityLabel={label}
                className='min-h-[34px] w-full rounded-[9px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-[9px] text-[13.5px] text-window-fg-color'
            />
            {errorMessage ? (
                <GtkLabel className='min-h-4 text-[12.5px] text-destructive-color'>{errorMessage}</GtkLabel>
            ) : null}
        </GtkBox>
    );
}

export default function FileNameModal({
    initialName,
    label = 'File name',
    confirmLabel = 'Confirm',
    validate,
    onConfirm,
    onCancel,
}: {
    initialName: string;
    label?: string;
    confirmLabel?: string;
    /** Returns an error message, or undefined when the name is valid. */
    validate?: (name: string) => string | undefined;
    onConfirm: (name: string) => Promise<void>;
    onCancel: () => void;
}) {
    const [name, setName] = useState(initialName);
    const [busy, setBusy] = useState(false);
    const errorMessage = validate?.(name);

    async function confirm() {
        if (errorMessage || busy) return;
        setBusy(true);
        try {
            await onConfirm(name);
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdwDialog onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 self-stretch p-4'>
                <FileNameField
                    label={label}
                    name={name}
                    onChangeText={setName}
                    errorMessage={errorMessage}
                    onSubmitEditing={confirm}
                />
                <GtkBox className='mt-3 flex-row justify-end gap-2 self-stretch'>
                    <GtkButton accessibilityRole='button' variant='flat' onPress={onCancel}>
                        <GtkLabel>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        accessibilityRole='button'
                        variant='suggested-action'
                        disabled={!!errorMessage || busy}
                        onPress={confirm}
                    >
                        <GtkLabel>{confirmLabel}</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
