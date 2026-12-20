import {
  APP_FILES_FOLDER_VIEWS_FOLDER,
  useExtensionPoint,
} from "@/extension-system/extension-points";
import { useAnchor } from "@/components/Popover";
import AdwSplitButton from "@/components/adw/AdwSplitButton";
import GtkBox from "@/components/adw/GtkBox";
import GtkModelButton from "@/components/adw/GtkModelButton";
import GtkPopoverMenu, { GtkPopoverSeparator } from "@/components/adw/GtkPopoverMenu";
import GtkPopoverMenuSection from "@/components/adw/GtkPopoverMenuSection";
import type { PointIdOf } from "@/extension-system/extension-points";
import {
  setSort,
  setViewMode,
  toggleHiddenFiles,
  type Prefs,
  type ViewMode,
} from "@/store/prefs_store";
import { usePrefs } from "@/hooks/prefs";

const SORT_OPTIONS: { id: Prefs["sortBy"]; label: string }[] = [
  { id: "name", label: "Name" },
  { id: "mtime", label: "Last Modified" },
  { id: "size", label: "Size" },
];

/**
 * View options, matching Nautilus' view controls: a split button whose main
 * action toggles the view mode and whose arrow opens the view options menu.
 */
export default function ViewOptions({
  point = APP_FILES_FOLDER_VIEWS_FOLDER,
}: {
  point?: PointIdOf<"folderView">;
}) {
  const { viewMode, showHiddenFiles, sortBy } = usePrefs();
  const { folderView: views } = useExtensionPoint(point);
  const menu = useAnchor();

  const active = views.find((view) => view.name === viewMode);

  const toggleView = () => {
    if (views.length < 2) {
      menu.open();
      return;
    }
    const idx = views.findIndex((view) => view.name === viewMode);
    const next = views[(idx + 1) % views.length];
    setViewMode(next.name as ViewMode);
  };

  return (
    <GtkBox ref={menu.ref} collapsable={false}>
      <AdwSplitButton
        variant="flat"
        label="View options"
        icon={(active?.icon as any) ?? "list"}
        onPress={toggleView}
        onPressArrow={menu.open}
      />
      <GtkPopoverMenu anchor={menu.anchor} onClose={menu.close}>
        <GtkPopoverMenuSection label="Sort">
          {SORT_OPTIONS.map((option) => (
            <GtkModelButton
              key={option.id}
              label={option.label}
              checked={sortBy === option.id}
              radio
              onPress={() => {
                setSort(option.id);
              }}
            />
          ))}
        </GtkPopoverMenuSection>
        <GtkPopoverSeparator />
        <GtkPopoverMenuSection>
          <GtkModelButton
            label="Show Hidden Files"
            checked={showHiddenFiles}
            onPress={() => {
              toggleHiddenFiles();
            }}
          />
        </GtkPopoverMenuSection>
      </GtkPopoverMenu>
    </GtkBox>
  );
}
