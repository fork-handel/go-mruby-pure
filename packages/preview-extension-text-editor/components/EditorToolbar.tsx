import { useState } from "react";
import GtkBox from "@plaatfm/ui/GtkBox";
import GtkMenuButton from "@plaatfm/ui/GtkMenuButton";
import GtkModelButton from "@plaatfm/ui/GtkModelButton";
import GtkPopoverMenu from "@plaatfm/ui/GtkPopoverMenu";
import GtkScrolledWindow from "@plaatfm/ui/GtkScrolledWindow";
import GtkSeparator from "@plaatfm/ui/GtkSeparator";
import GtkToggleButton from "@plaatfm/ui/GtkToggleButton";
import { useAnchor } from "@plaatfm/ui/Popover";
import { cn } from "@plaatfm/ui/cn";
import { ICON_FOR } from "@plaatfm/preview-extension-text-editor/editor/components/editorIcons";
import type { ActionDescriptor, ActionGroupDescriptor } from "@plaatfm/extension-system/types";

/**
 * The formatting bar, as the design board draws it: AdwToolbarView's second
 * top bar, built from the app's own Gtk widgets and sitting outside the
 * editor rather than inside its canvas.
 *
 * It never touches the editor. The shape arrives as data, the pressed and
 * disabled states arrive as published state, and pressing one sends an id
 * back -- which is the only thing that can cross a DOM component's boundary.
 */
export default function EditorToolbar({
  groups,
  active,
  enabled,
  onRun,
}: {
  groups: ActionGroupDescriptor[];
  active: Record<string, boolean>;
  enabled: Record<string, boolean>;
  onRun: (id: string) => void;
}) {
  if (!groups.length) return null;

  return (
    <GtkBox
      className={cn("h-[42px] shrink-0 flex-row items-center border-b px-2")}
    >
      {/* A ScrollView lays its children out through the content container, and
          RN rejects alignItems/justifyContent on the scroller's own style. */}
      <GtkScrolledWindow
        horizontal
        className={cn("flex-1")}
        contentContainerClassName={cn("flex-row items-center")}
      >
        {groups.map((group, index) => (
          <GtkBox key={group.id} className={cn("flex-row items-center")}>
            {/* Adwaita unlinked header-bar groups; the spacer parts them now. */}
            {index > 0 ? (
              <GtkSeparator orientation="vertical" className={cn("mx-[7px] h-[18px] self-center")} />
            ) : null}
            {group.actions.map((action) => (
              <ToolbarItem
                key={action.id}
                action={action}
                active={active}
                enabled={enabled}
                onRun={onRun}
              />
            ))}
          </GtkBox>
        ))}
      </GtkScrolledWindow>
    </GtkBox>
  );
}

function ToolbarItem({
  action,
  active,
  enabled,
  onRun,
}: {
  action: ActionDescriptor;
  active: Record<string, boolean>;
  enabled: Record<string, boolean>;
  onRun: (id: string) => void;
}) {
  const menu = useAnchor();
  const icon = ICON_FOR[action.icon ?? ""] ?? "circle";
  const isEnabled = enabled[action.id] ?? true;

  // A panel the editor owns -- search, emoji, the table grid. Running it opens
  // the panel over the canvas, where the editor can draw it.
  if (action.opensPanel || !action.children?.length) {
    return (
      <GtkToggleButton
        icon={icon}
        checked={active[action.id] ?? false}
        disabled={!isEnabled}
        accessibilityLabel={action.title}
        onPress={() => onRun(action.id)}
      />
    );
  }

  return (
    <GtkBox ref={menu.ref} collapsable={false}>
      <GtkMenuButton
        icon={icon}
        open={!!menu.anchor}
        disabled={!isEnabled}
        accessibilityLabel={action.title}
        onPress={menu.open}
      />
      <GtkPopoverMenu anchor={menu.anchor} onClose={menu.close}>
        {action.children.map((child) => (
          <GtkModelButton
            key={child.id}
            label={child.title}
            icon={ICON_FOR[child.icon ?? ""] ?? undefined}
            checked={active[child.id] ?? false}
            disabled={!(enabled[child.id] ?? true)}
            onPress={() => {
              onRun(child.id);
              menu.close();
            }}
          />
        ))}
      </GtkPopoverMenu>
    </GtkBox>
  );
}

/** Keeps the published descriptors until the editor sends new ones. */
export function useToolbarGroups() {
  return useState<ActionGroupDescriptor[]>([]);
}
