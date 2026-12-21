import {useLocalSearchParams} from 'expo-router';
import UnlockVault from '@/components/logged_in/vault/UnlockVault';

export default function RcloneUnlock() {
    const {spaceId, vaultRoot, redirectUrl, cancelUrl} = useLocalSearchParams<{
        spaceId?: string;
        vaultRoot?: string;
        redirectUrl?: string;
        cancelUrl?: string;
    }>();

    return <UnlockVault spaceId={spaceId} vaultRoot={vaultRoot} redirectUrl={redirectUrl} cancelUrl={cancelUrl} />;
}
