import AdwDialog from '@plaatfm/ui/AdwDialog';
import {useState} from 'react';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Port of web-app-files/src/components/Modals/SetLinkPasswordModal.vue.
 * Dropped versus web: the password-policy strength meter/generator (no
 * `usePasswordPolicyService` here) — a plain required password field.
 *
 * Wired from EditDropdown.tsx's "Add/Edit password" flow, which previously
 * had its own inline `TextInput` for this.
 */
export default function SetLinkPasswordModal({
    hasPassword,
    errorMessage,
    onConfirm,
    onCancel,
}: {
    hasPassword: boolean;
    /** Surfaced by the caller, e.g. a banned-password rejection from the server. */
    errorMessage?: string;
    onConfirm: (password: string) => Promise<void>;
    onCancel: () => void;
}) {
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);

    async function confirm() {
        if (!password || busy) return;
        setBusy(true);
        try {
            await onConfirm(password);
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdwDialog title='Link Password' onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 p-4'>
                <GtkLabel className='mb-2'>{hasPassword ? 'Edit password' : 'Set password'}</GtkLabel>
                <GtkEntry
                    value={password}
                    onChangeText={setPassword}
                    onSubmitEditing={confirm}
                    secureTextEntry
                    autoFocus
                    placeholder={hasPassword ? '●●●●●●●●' : undefined}
                    accessibilityLabel='Password'
                    className={`rounded-md border px-3 py-2 text-sm text-role-on-surface ${errorMessage ? '' : ''}`}
                />
                <GtkLabel className='mt-1 min-h-4'>{errorMessage ?? ''}</GtkLabel>
                <GtkBox className='mt-3 flex-row justify-end gap-2'>
                    <GtkButton accessibilityRole='button' onPress={onCancel} className='px-3 py-1.5'>
                        <GtkLabel className=''>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        accessibilityRole='button'
                        disabled={!password || busy}
                        onPress={confirm}
                        className={`rounded-full px-3 py-1.5 ${!password || busy ? '' : ''}`}
                    >
                        <GtkLabel className={!password || busy ? '' : ''}>Save</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
