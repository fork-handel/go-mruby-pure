import ServerSwitcher from '@/screens/logged_in/accounts/ServerSwitcher';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function ServerSwitcherDialog() {
    return <ServerSwitcher onClose={() => void navigateBack()} />;
}
