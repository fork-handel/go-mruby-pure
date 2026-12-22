import NewButton from '@/screens/logged_in/admin-settings/primary-action/NewButton';
import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';

/** Users.vue's "New user", contributed to the window's primary action slot. */
export default function NewUserButton() {
    return <NewButton label='New user' testID='New user' onPress={() => navigateToScreen(Screens.CREATE_USER)} />;
}
