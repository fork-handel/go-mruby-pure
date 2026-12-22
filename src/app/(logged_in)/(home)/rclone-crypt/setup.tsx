import {useLocalSearchParams} from 'expo-router';
import VaultSetup from '@/screens/logged_in/vault/VaultSetup';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {navigateBack} from '@plaatfm/core/utils/navigation';

/**
 * Hosts VaultSetup.tsx the same way unlock.tsx hosts UnlockVault.tsx. In web
 * this screen has no dedicated route — VaultSetup.vue is plugged in as the
 * rclone-crypt vault extension's `creation.setupComponent`
 * (web-app-rclone-crypt/src/extensions/vault.ts) and shown inline by
 * whatever wizard is creating the vault — but this app has no such wizard to
 * embed it in, so it gets its own route to make the screen reachable at all.
 *
 * VaultSetup itself is unchanged: "Create vault" still refuses instead of
 * creating one (no integrity-token writer is ported — see its own docstring
 * for why that refusal is load-bearing). This route only supplies the
 * card chrome and a Cancel action, mirroring unlock.tsx's layout.
 */
export default function RcloneSetup() {
    const {vaultName, errorMessage} = useLocalSearchParams<{
        vaultName?: string;
        errorMessage?: string;
    }>();

    return (
        <GtkBox className='flex-1 items-center justify-center p-8'>
            <GtkBox className='w-full max-w-sm p-6'>
                <VaultSetup vaultName={vaultName || 'New vault'} errorMessage={errorMessage} />
                <GtkBox className='mt-4 flex-row justify-end'>
                    <GtkButton
                        accessibilityRole='button'
                        onPress={() => void navigateBack()}
                        className='border px-4 py-2'
                    >
                        <GtkLabel className=''>Cancel</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </GtkBox>
    );
}
