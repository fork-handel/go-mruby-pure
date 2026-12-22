import AdwDialog from '@plaatfm/ui/AdwDialog';
import {useState} from 'react';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Port of web-app-files/src/components/Modals/CreateSpaceModal.vue, minus
 * the vault/end-to-end-encryption step (same gap as CreateFolderModal.tsx —
 * no vault claim registry here).
 *
 * Validation mirrors useIsResourceNameValid's `isSpaceNameValid`: non-empty
 * (after trim), no leading/trailing whitespace, <=256 bytes, and none of
 * `/ \ . : ? * " < > |`.
 */
const MAX_NAME_BYTES = 256;
const FORBIDDEN = /[/\\.:?*"><|]/;

export function validateSpaceName(name: string): string | undefined {
    if (name.trim() === '') return 'The Space name cannot be empty';
    if (new TextEncoder().encode(name).length > MAX_NAME_BYTES) return 'The Space name is too long';
    if (name.trim() !== name) return 'The Space name cannot start or end with whitespace';
    if (FORBIDDEN.test(name)) {
        return 'The Space name cannot contain the following characters: / \\ . : ? * " > < |';
    }
    return undefined;
}

export default function CreateSpaceModal({
    initialName = 'New space',
    withOptions = false,
    onConfirm,
    onCancel,
}: {
    initialName?: string;
    /** Also ask for the options a new, empty space takes. */
    withOptions?: boolean;
    onConfirm: (name: string, options?: {subtitle?: string}) => Promise<void>;
    onCancel: () => void;
}) {
    const [name, setName] = useState(initialName);
    const [subtitle, setSubtitle] = useState('');
    const [busy, setBusy] = useState(false);
    const errorMessage = validateSpaceName(name);

    async function confirm() {
        if (errorMessage || busy) return;
        setBusy(true);
        try {
            await onConfirm(name, withOptions && subtitle ? {subtitle} : undefined);
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdwDialog title='New Space' onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 p-4'>
                <GtkLabel className='mb-2'>Space name</GtkLabel>
                <GtkEntry
                    testID='Space name'
                    value={name}
                    onChangeText={setName}
                    onSubmitEditing={confirm}
                    autoFocus
                    accessibilityLabel='Space name'
                    className={`rounded-md border px-3 py-2 text-sm text-role-on-surface ${errorMessage ? '' : ''}`}
                />
                <GtkLabel className='mt-1 min-h-4'>{errorMessage ?? ''}</GtkLabel>
                {withOptions ? (
                    <>
                        <GtkLabel className='mb-2'>Space subtitle</GtkLabel>
                        <GtkEntry
                            testID='Space subtitle'
                            value={subtitle}
                            onChangeText={setSubtitle}
                            onSubmitEditing={confirm}
                            accessibilityLabel='Space subtitle'
                            className='rounded-md border px-3 py-2 text-sm text-role-on-surface'
                        />
                    </>
                ) : null}
                <GtkBox className='mt-3 flex-row justify-end gap-2'>
                    <GtkButton accessibilityRole='button' onPress={onCancel} className='px-3 py-1.5'>
                        <GtkLabel className=''>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        testID='Create'
                        accessibilityRole='button'
                        disabled={!!errorMessage || busy}
                        onPress={confirm}
                        className={`rounded-full px-3 py-1.5 ${errorMessage || busy ? '' : ''}`}
                    >
                        <GtkLabel className={errorMessage || busy ? '' : ''}>Create</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
