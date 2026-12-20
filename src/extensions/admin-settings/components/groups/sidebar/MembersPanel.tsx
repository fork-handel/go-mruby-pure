import type { User } from "@/api/rest/types";
import AdwPreferencesGroup from "@/components/adw/AdwPreferencesGroup";
import AdwSpinner from "@/components/adw/AdwSpinner";
import AdwStatusPage from "@/components/adw/AdwStatusPage";
import MembersRoleSection from "@/extensions/admin-settings/components/groups/sidebar/MembersRoleSection";
import GtkBox from "@/components/adw/GtkBox";
import GtkSearchBar from "@/components/adw/GtkSearchBar";
import { cn } from "@/lib/cn";

/**
 * Groups/SideBar/MembersPanel.vue. The Vue component owns its own fetch
 * (getGroup with `expand: ['members']`) and local pagination — here `members`
 * comes in as a prop (the route wires listGroupMembers), and pagination is
 * dropped in favour of one scrolling list, the simplification the files list
 * makes too.
 */
export default function MembersPanel({
  members,
  isLoading = false,
  filterTerm,
  onFilterChange,
}: {
  members: User[];
  isLoading?: boolean;
  filterTerm: string;
  onFilterChange: (term: string) => void;
}) {
  const term = filterTerm.trim().toLowerCase();
  const filtered = term
    ? members.filter((member) => member.displayName.toLowerCase().includes(term))
    : members;

  return (
    <GtkBox className={cn("gap-3")}>
      <GtkSearchBar
        value={filterTerm}
        onChangeText={onFilterChange}
        placeholder="Search for members"
        className={cn("w-full")}
      />

      {isLoading ? (
        <GtkBox className={cn("items-center p-4")}>
          <AdwSpinner />
        </GtkBox>
      ) : filtered.length === 0 ? (
        <AdwStatusPage icon="users" title="No members found" />
      ) : (
        <AdwPreferencesGroup title="Members">
          <MembersRoleSection members={filtered} />
        </AdwPreferencesGroup>
      )}
    </GtkBox>
  );
}
