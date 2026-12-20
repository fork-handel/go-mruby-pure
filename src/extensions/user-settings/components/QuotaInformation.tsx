import GtkBox from "@/components/adw/GtkBox";
import GtkImage from "@/components/adw/GtkImage";
import GtkLabel from "@/components/adw/GtkLabel";

/**
 * Port of web-runtime/src/components/Account/QuotaInformation.vue — personal
 * storage usage line + progress bar. Self-contained: `quota` is a plain
 * number pair, no store or endpoint involved.
 */
function formatBytes(bytes: number) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** exp).toFixed(exp ? 1 : 0)} ${units[exp]}`;
}

export default function QuotaInformation({
  quota,
}: {
  quota: { total?: number; used?: number };
}) {
  const total = quota.total || 0;
  const used = quota.used || 0;
  const limited = !Number.isNaN(quota.total) && total !== 0;
  const percent = limited ? Math.round((used / total) * 10000) / 100 : 0;
  const barColor = percent < 90 ? "" : "";

  return (
    <GtkBox className="flex-row items-center gap-2">
      <GtkImage name="hard-drive" />
      <GtkBox className="flex-1">
        <GtkLabel className="">
          {total
            ? `${formatBytes(used)} of ${formatBytes(total)} used (${percent}%)`
            : `${formatBytes(used)} used`}
        </GtkLabel>
        {limited ? (
          <GtkBox className="mt-1 h-1.5 w-full overflow-hidden">
            <GtkBox
              className={`h-full rounded-full ${barColor}`}
              style={{ width: `${Math.min(percent, 100)}%` }}
            />
          </GtkBox>
        ) : null}
      </GtkBox>
    </GtkBox>
  );
}
