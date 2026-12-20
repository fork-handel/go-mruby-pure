import { useMemo, useState } from "react";
import AdwPreferencesGroup from "@/components/adw/AdwPreferencesGroup";
import AdwStatusPage from "@/components/adw/AdwStatusPage";
import GtkSearchBar from "@/components/adw/GtkSearchBar";
import MembersRoleSection, { type SpaceMember } from "@/extensions/admin-settings/components/spaces/sidebar/MembersRoleSection";
import GtkBox from "@/components/adw/GtkBox";

export type SpaceMemberWithRole = SpaceMember & { role: string };

/**
 * components/Spaces/SideBar/MembersPanel.vue: a search box over the space's
 * members, grouped by role (manager/editor/viewer/...), with a "Custom role"
 * group for members whose permission carries no known role. Fuse.js fuzzy
 * search becomes a plain case-insensitive substring filter (see ponytail note
 * below); `useLocalPagination`'s 20-per-page inline pagination is dropped —
 * sidebar member lists are short in practice, add it back if that stops
 * holding.
 */
export default function MembersPanel({ members }: { members: SpaceMemberWithRole[] }) {
  const [term, setTerm] = useState("");

  // ponytail: substring match, not Fuse.js fuzzy search — good enough for a
  // sidebar filter box; swap for a fuzzy matcher if members start expecting typo-tolerance.
  const filtered = useMemo(() => {
    const t = term.trim().toLowerCase();
    return t ? members.filter((m) => m.displayName.toLowerCase().includes(t)) : members;
  }, [members, term]);

  const roles = useMemo(
    () => [...new Set(filtered.filter((m) => m.role).map((m) => m.role))],
    [filtered],
  );
  const withoutRole = filtered.filter((m) => !m.role);

  return (
    <GtkBox className="gap-3">
      <GtkSearchBar
        value={term}
        onChangeText={setTerm}
        placeholder="Search for members"
        className="w-full"
      />

      {!filtered.length ? <AdwStatusPage icon="users" title="No members found" /> : null}

      {roles.map((role) => (
        <AdwPreferencesGroup key={role} title={role}>
          <MembersRoleSection members={filtered.filter((m) => m.role === role)} term={term} />
        </AdwPreferencesGroup>
      ))}

      {withoutRole.length ? (
        <AdwPreferencesGroup title="Custom role">
          <MembersRoleSection members={withoutRole} term={term} />
        </AdwPreferencesGroup>
      ) : null}
    </GtkBox>
  );
}
