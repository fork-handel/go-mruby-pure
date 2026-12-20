import type {ShareRole} from "@/api/rest/types";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";

/**
 * web-app-files/src/components/SideBar/Shares/Shared/RoleItem.vue: a role's
 * name plus its description, used inside RoleDropdown's option list.
 */
export default function RoleItem({ role }: { role: ShareRole }) {
  return (
    <GtkBox className="shrink">
      <GtkLabel className="">{role.displayName}</GtkLabel>
      {role.description ? (
        <GtkLabel className="">{role.description}</GtkLabel>
      ) : null}
    </GtkBox>
  );
}
