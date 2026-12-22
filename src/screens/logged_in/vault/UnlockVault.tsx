import {useState} from 'react';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';

import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import type {Space} from '@plaatfm/core/client/domain';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';
import {showErrorMessage} from '@plaatfm/core/store/messages_store';
import {unlockVault} from '@plaatfm/core/store/vault_store';
import {navigateToCancel} from '@plaatfm/core/utils/navigation';

import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};

type Props = {
    spaceId?: string;
    vaultRoot?: string;
    redirectUrl?: string;
    cancelUrl?: string;
    drives: Space[];
};

/**
 * Ported from web-app-rclone-crypt/src/views/UnlockVault.vue, reduced to the
 * unlock path only (`needsSetup === false`): no VaultSetup.vue port, and no
 * `probeVaultNeedsSetup`/`unlockVault` crypto engine from
 * web-app-rclone-crypt/src/unlock.ts — none of that (nor its `useVaultStore`)
 * exists on this port yet.
 *
 * That means a wrong password CANNOT be detected. Accepting one anyway would
 * report "unlocked" and then hand back ciphertext as if it were the user's
 * files, so this screen refuses to unlock until the rclone-crypt integrity
 * check is ported. Failing closed is the only safe behaviour for a screen whose
 * whole job is proving a password is right.
 */
function UnlockVault({spaceId, vaultRoot, redirectUrl, cancelUrl, drives}: Props) {
    const serverUrl = useServerUrl();
    const space = drives.find((d) => d.id === spaceId);

    useDidMount(() => {
        void fetchDrives(serverUrl);
    });

    const [password, setPassword] = useState('');
    const root = vaultRoot || '/';
    const vaultName = root.split('/').filter(Boolean).pop() || space?.name || root;

    function onSubmit() {
        if (!password) return;

        // No integrity check exists, so there is no way to tell a right password
        // from a wrong one. See the note above.
        showErrorMessage({
            title: 'Encrypted folders are not supported yet',
            desc: 'This build cannot verify the password, so it will not decrypt the folder.',
        });
        void unlockVault;
        void redirectUrl;
        void space;
    }

    function onCancel() {
        navigateToCancel(cancelUrl);
    }

    return (
        <GtkBox className='flex-1 items-center justify-center p-8'>
            <GtkBox className='w-full max-w-sm gap-4 p-6'>
                <GtkLabel className=''>Unlock folder</GtkLabel>
                <GtkLabel className=''>
                    “{vaultName}” is end-to-end encrypted. Enter its password to decrypt the files on this device.
                </GtkLabel>
                <GtkEntry
                    value={password}
                    onChangeText={setPassword}
                    placeholder='Password'
                    secureTextEntry
                    accessibilityLabel='Password'
                    className='border px-3 py-2'
                />
                <GtkBox className='flex-row justify-end gap-2'>
                    <GtkButton accessibilityRole='button' onPress={onCancel} className='border px-4 py-2'>
                        <GtkLabel className=''>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        accessibilityRole='button'
                        disabled={!password}
                        onPress={onSubmit}
                        className={`rounded-full px-4 py-2 ${password ? '' : ''}`}
                    >
                        <GtkLabel className={password ? '' : ''}>Unlock</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </GtkBox>
    );
}

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
}));

export default withDatabase(enhanced(UnlockVault));
