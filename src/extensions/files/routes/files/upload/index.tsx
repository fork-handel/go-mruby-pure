import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";

/**
 * FilesDrop.vue is reached with a public-link token (`/s/{token}`-style route
 * in web); there's nothing to upload to without one. The real screen is
 * `[token].tsx` — this bare `/files/upload` is just the "no link" fallback.
 */
export default function Upload() {
  return (
    <GtkBox className="flex-1 items-center justify-center p-8">
      <GtkLabel className="text-center">
        This upload link is missing its token.
      </GtkLabel>
    </GtkBox>
  );
}
