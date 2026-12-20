import GtkBox from "@/components/adw/GtkBox";
import GtkScrolledWindow from "@/components/adw/GtkScrolledWindow";
import AppTemplate from "@/extensions/admin-settings/components/AppTemplate";
import RequireAbility from "@/extensions/admin-settings/components/RequireAbility";
import InfoSection from "@/extensions/admin-settings/components/general/InfoSection";
import { serverEdition, serverVersion } from "@/store/capabilities_store";
import { useServerUrl } from "@/context/server";
import { cn } from "@/lib/cn";

/**
 * General.vue: what this server is -- one AdwPreferencesPage of groups rather
 * than a logo beside a table followed by loose labels over bare inputs.
 */
function AdminGeneral() {
  const serverUrl = useServerUrl();
  return (
    <AppTemplate>
      <GtkScrolledWindow contentContainerClassName={cn("items-center p-4")}>
        <GtkBox className={cn("w-full max-w-[640px] gap-5")}>
          <InfoSection edition={serverEdition(serverUrl)} version={serverVersion(serverUrl)} serverUrl={serverUrl} />
        </GtkBox>
      </GtkScrolledWindow>
    </AppTemplate>
  );
}

export default function Guarded() {
  return (
    <RequireAbility action="read-all" subject="Setting">
      <AdminGeneral />
    </RequireAbility>
  );
}
