import NewButton from '@/screens/logged_in/admin-settings/primary-action/NewButton';
import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';

/** Groups.vue's "New group", contributed to the window's primary action slot. */
export default function NewGroupButton() {
    return <NewButton label='New group' testID='New group' onPress={() => navigateToScreen(Screens.CREATE_GROUP)} />;
}
