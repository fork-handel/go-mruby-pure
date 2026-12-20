import GtkBox from "@/components/adw/GtkBox";
import GtkButton from "@/components/adw/GtkButton";
import GtkImage from "@/components/adw/GtkImage";
import FilesCreateOrUploadMenu from "@/extensions/files/components/FilesCreateOrUploadMenu";
import { useAnchor } from "@/components/Popover";
import { useAppBar } from "@/hooks/app_bar";
import { canCreatePermissions } from "@/actions/types";

/**
 * The same action in its floating position, filling
 * `APP_RUNTIME_FLOATING_ACTION`. AppFloatingActionButton decides *whether*
 * the slot shows (the breakpoint); this decides what it looks like.
 */
export default function FilesFab() {
  const menu = useAnchor();
  // The floating twin of FilesNewButton: no creation affordance in a
  // folder the account cannot write to.
  const { folderPermissions } = useAppBar();
  if (!canCreatePermissions(folderPermissions)) return null;

  return (
    <GtkBox ref={menu.ref} collapsable={false}>
      <GtkButton
        accessibilityRole="button"
        accessibilityLabel="New"
        onPress={menu.open}
        className="absolute bottom-5 right-5 size-14 items-center justify-center"
      >
        <GtkImage name="plus" size={26} className="" />
      </GtkButton>
      {menu.anchor ? <FilesCreateOrUploadMenu anchor={menu.anchor} onClose={menu.close} /> : null}
    </GtkBox>
  );
}
