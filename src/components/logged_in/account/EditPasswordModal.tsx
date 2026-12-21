import {useMemo, useState} from 'react';
import AdwAlertDialog from '@plaatfm/ui/AdwAlertDialog';
import AdwPasswordEntryRow from '@plaatfm/ui/AdwPasswordEntryRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * Port of web-runtime/src/components/EditPasswordModal.vue, as the
 * AdwAlertDialog it is: a heading, the three fields as the dialog's `child`,
 * and Cancel / Change Password as its responses.
 *
 * Uses AdwPasswordEntryRow (same Adwaita entry-row family as the logged-out
 * server screen uses AdwEntryRow), inside an AdwPreferencesGroup for the
 * boxed-list border/separators, matching Adwaita's password entry row.
 */
export default function EditPasswordModal({
    onSubmit,
    onClose,
}: {
    onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
    onClose: () => void;
}) {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
    const [submitError, setSubmitError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const newPasswordError = useMemo(() => {
        if (!currentPassword.trim() || !newPassword.trim()) return '';
        if (currentPassword.trim() !== newPassword.trim()) return '';
        return 'New password must be different from current password';
    }, [currentPassword, newPassword]);

    const confirmError = useMemo(() => {
        if (!newPassword.trim() || !newPasswordConfirm.trim()) return '';
        if (newPassword.trim() === newPasswordConfirm.trim()) return '';
        return 'Password and password confirmation must be identical';
    }, [newPassword, newPasswordConfirm]);

    const disabled =
        submitting ||
        !currentPassword.trim() ||
        !newPassword.trim() ||
        newPassword.trim() !== newPasswordConfirm.trim() ||
        currentPassword.trim() === newPassword.trim();

    async function submit() {
        if (disabled) return;
        setSubmitError('');
        setSubmitting(true);
        try {
            await onSubmit(currentPassword.trim(), newPassword.trim());
        } catch (e) {
            setSubmitError(e instanceof Error ? e.message : 'Failed to change password');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <AdwAlertDialog
            heading='Change Password'
            closeResponse='cancel'
            onResponse={(id) => (id === 'cancel' ? onClose() : void submit())}
            responses={[
                {id: 'cancel', label: 'Cancel'},
                {id: 'change', label: 'Change Password', appearance: 'suggested', enabled: !disabled},
            ]}
        >
            <GtkBox className='w-full gap-2 self-stretch'>
                <AdwPreferencesGroup>
                    <AdwPasswordEntryRow
                        title='Current password'
                        testID='current password'
                        value={currentPassword}
                        onChangeText={setCurrentPassword}
                    />
                    <AdwPasswordEntryRow
                        title='New password'
                        testID='new password'
                        value={newPassword}
                        onChangeText={setNewPassword}
                        error={newPasswordError || undefined}
                    />
                    <AdwPasswordEntryRow
                        title='Repeat new password'
                        testID='new password repeat'
                        value={newPasswordConfirm}
                        onChangeText={setNewPasswordConfirm}
                        error={confirmError || undefined}
                        onSubmitEditing={submit}
                    />
                </AdwPreferencesGroup>
                {submitError ? (
                    <GtkLabel testID='Error' className='px-3 text-[12.5px] text-destructive-color'>
                        {submitError}
                    </GtkLabel>
                ) : null}
            </GtkBox>
        </AdwAlertDialog>
    );
}
