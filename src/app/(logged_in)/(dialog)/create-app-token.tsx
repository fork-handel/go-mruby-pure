import AppTokenModal from '@/extensions/user-settings/components/AppTokenModal';
import {createAppToken} from '@/actions/remote/app_token';
import {useServerUrl} from '@/context/server';
import {navigateBack} from '@/utils/navigation';

function expiryDuration(expiresAt: Date) {
    const hours = Math.max(1, Math.ceil((expiresAt.getTime() - Date.now()) / 3_600_000));
    return `${hours}h`;
}

export default function CreateAppToken() {
    const serverUrl = useServerUrl();
    return (
        <AppTokenModal
            onClose={() => void navigateBack()}
            onCreate={async (label, expiresAt) => {
                if (!serverUrl) {
                    throw new Error('No active server.');
                }
                const {token: created, error} = await createAppToken(serverUrl, label, expiryDuration(expiresAt));
                if (error || !created) {
                    throw error ?? new Error('Could not create the app token.');
                }
                return {token: created.token, expiresAt: created.expiration_date};
            }}
        />
    );
}
