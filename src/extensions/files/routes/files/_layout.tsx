import { Slot } from "expo-router";
import GtkBox from "@/components/adw/GtkBox";

const APPID = "files";

export default function FilesLayout() {
  return (
    <GtkBox className="flex-1">
      <GtkBox className="flex-1">
        <Slot />
      </GtkBox>
    </GtkBox>
  );
}
