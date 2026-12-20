import NewButton from "@/extensions/admin-settings/components/primary-action/NewButton";
import {Screens} from "@/constants";
import {navigateToScreen} from "@/utils/navigation";

/** Groups.vue's "New group", contributed to the window's primary action slot. */
export default function NewGroupButton() {
  return (
    <NewButton
      label="New group"
      testID="New group"
      onPress={() => navigateToScreen(Screens.CREATE_GROUP)}
    />
  );
}
