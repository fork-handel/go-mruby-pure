import ServerSwitcher from '@/components/accounts/ServerSwitcher';
import {navigateBack} from '@/utils/navigation';

export default function ServerSwitcherDialog() {
    return <ServerSwitcher onClose={() => void navigateBack()} />;
}
