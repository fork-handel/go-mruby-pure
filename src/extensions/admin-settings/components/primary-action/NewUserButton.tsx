import NewButton from "@/extensions/admin-settings/components/primary-action/NewButton";
import {Screens} from "@/constants";
import {navigateToScreen} from "@/utils/navigation";

/** Users.vue's "New user", contributed to the window's primary action slot. */
export default function NewUserButton() {
  return (
    <NewButton
      label="New user"
      testID="New user"
      onPress={() => navigateToScreen(Screens.CREATE_USER)}
    />
  );
}
