import {useState} from 'react';
import GtkEntry from '@/components/adw/GtkEntry';
import {showErrorMessage} from '@/store/messages_store';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Ported from web-app-rclone-crypt/src/components/VaultSetup.vue's UI: the
 * password prompt a vault-creation flow shows before it asks the server to
 * make the folder/space. Vue's version exposes a `finalize(space, vaultRoot)`
 * that a wizard calls after creation, which writes an rclone-crypt integrity
 * token via `createEngine()` + `writeIntegrityToken()`
 * (web-app-rclone-crypt/src/crypto/engine.ts, .../integrity.ts) — neither has
 * a port here, and no vault-creation route exists in this app yet to call
 * this component's `finalize` at all.
 *
 * Wiring a "Create" action that silently completed without an integrity
 * token would leave a vault nothing can ever unlock (see UnlockVault.tsx's
 * fail-closed note — it's the same hazard from the other direction), so this
 * refuses the same way: pressing "Create vault" always shows an error
 * instead of finalizing.
 */
export default function VaultSetup({
    vaultName,
    errorMessage,
}: {
    /** Cleartext name of the vault about to be created, e.g. `Project archive.vault`. */
    vaultName: string;
    /** Error to surface on the password field, e.g. a password the vault rejected. */
    errorMessage?: string;
}) {
    const [passphrase, setPassphrase] = useState('');

    function onSubmit() {
        if (!passphrase) return;

        // No integrity-token writer exists, so a vault "created" here could
        // never be unlocked again. See the note above.
        showErrorMessage({
            title: 'Encrypted folders are not supported yet',
            desc: "This build cannot write the vault's integrity token, so it will not create the folder.",
        });
    }

    return (
        <GtkBox className='gap-4'>
            <GtkBox className='flex-row items-start gap-3'>
                <GtkImage name='lock' className='' />
                <GtkBox className='min-w-0 flex-1'>
                    <GtkLabel className='mb-1'>“{vaultName}” is end-to-end encrypted</GtkLabel>
                    <GtkLabel className=''>
                        Set the password that unlocks it. OpenCloud cannot recover it. Without the password the files
                        are lost, so keep it in a password manager.
                    </GtkLabel>
                </GtkBox>
            </GtkBox>
            <GtkEntry
                value={passphrase}
                onChangeText={setPassphrase}
                placeholder='Password'
                secureTextEntry
                accessibilityLabel='Password'
                className='border px-3 py-2'
            />
            {errorMessage ? <GtkLabel className=''>{errorMessage}</GtkLabel> : null}
            <GtkButton
                accessibilityRole='button'
                disabled={!passphrase}
                onPress={onSubmit}
                className={`self-start rounded-full px-4 py-2 ${passphrase ? '' : ''}`}
            >
                <GtkLabel className={passphrase ? '' : ''}>Create vault</GtkLabel>
            </GtkButton>
        </GtkBox>
    );
}
