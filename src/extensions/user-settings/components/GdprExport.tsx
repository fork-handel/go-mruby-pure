import AdwSpinner from "@/components/adw/AdwSpinner";
import GtkBox from "@/components/adw/GtkBox";
import GtkImage from "@/components/adw/GtkImage";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";

/**
 * Port of web-runtime/src/components/Account/GdprExport.vue — request /
 * download the personal-data export file.
 *
 * Vue polls `webdav.getFileInfo` for `.personal_data_export.json` and calls
 * `graphAuthenticated.users.exportPersonalData`. Both underlying calls now
 * exist (`exportPersonalData` in `src/api/rest/users.ts`, `stat` in
 * `src/api/rest/webdav.ts`), but this component is not mounted anywhere yet:
 * the account route renders its own export button. State and actions stay as
 * props so a future caller can wire it without changing the markup.
 */
export default function GdprExport({
  loading = false,
  exportInProgress = false,
  exportDate,
  onRequestExport,
  onDownload,
}: {
  loading?: boolean;
  exportInProgress?: boolean;
  /** Set once an export file exists, i.e. `exportFile` is present in the Vue version. */
  exportDate?: string;
  onRequestExport: () => void;
  onDownload?: () => void;
}) {
  if (loading) {
    return <AdwSpinner />;
  }

  if (exportInProgress) {
    return (
      <GtkBox className="flex-row items-center gap-1">
        <GtkImage name="clock" className="" />
        <GtkLabel className="">
          Export is being processed. This can take up to 24 hours.
        </GtkLabel>
      </GtkBox>
    );
  }

  return (
    <GtkBox className="flex-row gap-4">
      <GtkButton accessibilityRole="button" onPress={onRequestExport} className="flex-row items-center gap-1">
        <GtkImage name="circle-help" />
        <GtkLabel className="">Request new export</GtkLabel>
      </GtkButton>
      {exportDate ? (
        <GtkButton accessibilityRole="button" onPress={onDownload} className="flex-row items-center gap-1">
          <GtkImage name="download" />
          <GtkLabel className="">Download</GtkLabel>
        </GtkButton>
      ) : null}
    </GtkBox>
  );
}
