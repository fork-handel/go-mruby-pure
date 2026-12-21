import SignOutConfirm from '@/components/logged_in/auth/SignOutConfirm';
import {logout} from '@/commands/remote/session';
import {useServerUrl} from '@/context/server';
import {navigateBack} from '@/utils/navigation';

export default function SignOut() {
    const serverUrl = useServerUrl();
    return (
        <SignOutConfirm
            onClose={() => void navigateBack()}
            onSignOut={() => void (serverUrl && logout(serverUrl, undefined))}
        />
    );
}
