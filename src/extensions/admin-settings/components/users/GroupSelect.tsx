import AdwStatusPage from "@/components/adw/AdwStatusPage";
import GtkScrolledWindow from "@/components/adw/GtkScrolledWindow";
import type { Group } from "@/api/rest/types";
import GtkCheckButton from "@/components/adw/GtkCheckButton";
import AdwAvatar from "@/components/adw/AdwAvatar";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";

/**
 * GroupSelect.vue, ported without oc-select — a checkbox list in a
 * GtkScrolledWindow (groupOptions is always a short admin-facing list, never long
 * enough to need FlashList).
 */
export default function GroupSelect({
  selectedGroups,
  groupOptions,
  onSelectedOptionChange,
}: {
  selectedGroups: Group[];
  groupOptions: Group[];
  onSelectedOptionChange: (groups: Group[]) => void;
}) {
  function toggle(group: Group) {
    const isSelected = selectedGroups.some((g) => g.id === group.id);
    onSelectedOptionChange(
      isSelected
        ? selectedGroups.filter((g) => g.id !== group.id)
        : [...selectedGroups, group],
    );
  }

  return (
    <GtkBox>
      <GtkLabel className="mb-1">Groups</GtkLabel>
      <GtkScrolledWindow className="max-h-64 border">
        {groupOptions.map((group) => {
          const readonly = group.groupTypes?.includes("ReadOnly");
          const checked = selectedGroups.some((g) => g.id === group.id);
          return (
            <GtkBox
              key={group.id ?? group.displayName}
              className="flex-row items-center gap-2 border-b px-3 py-2"
            >
              <GtkCheckButton
                testID={`Select group ${group.displayName ?? ""}`}
                checked={checked}
                disabled={readonly}
                label={`Select group ${group.displayName ?? ""}`}
                onPress={() => toggle(group)}
              />
              <AdwAvatar name={group.displayName ?? ""} size={16} />
              <GtkLabel className="">{group.displayName}</GtkLabel>
            </GtkBox>
          );
        })}
        {groupOptions.length === 0 ? (
          <AdwStatusPage icon="users" compact title="No groups available." className="py-3" />
        ) : null}
      </GtkScrolledWindow>
    </GtkBox>
  );
}
