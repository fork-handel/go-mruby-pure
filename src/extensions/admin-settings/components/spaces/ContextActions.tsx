import type { SpaceAction } from "@/extensions/admin-settings/components/spaces/sidebar/ActionsPanel";
import GtkBox from "@/components/adw/GtkBox";
import GtkImage from "@/components/adw/GtkImage";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";

/**
 * components/Spaces/ContextActions.vue: the same action set as
 * sidebar/ActionsPanel.tsx (both read `spacesContextActionsExtensionPoint`
 * filtered actions there), rendered as a dropdown/menu instead of a sidebar
 * list. Reuses `SpaceAction`, one action per line like the Vue menu's oc-list
 * (a row of them overflowed ContextMenuOverlay's 244px popover, hiding
 * Disable/Delete).
 */
export default function ContextActions({ actions }: { actions: SpaceAction[] }) {
  if (!actions.length) return null;

  return (
    <GtkBox>
      {actions.map((action) => (
        <GtkButton
          key={action.id}
          testID={action.label}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          className="h-8 flex-row items-center gap-2 px-3"
        >
          <GtkImage name={action.icon ?? "dot"} size={16} className="" />
          <GtkLabel className="">{action.label}</GtkLabel>
        </GtkButton>
      ))}
    </GtkBox>
  );
}
