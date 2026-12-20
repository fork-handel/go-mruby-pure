
import type { Resource } from "@/api/rest/webdav";
import GtkImage from "@/components/adw/GtkImage";
import GtkLabel from "@/components/adw/GtkLabel";

/** ResourceName.vue: name, with the extension kept visible and a favourite star. */
export default function ResourceName({ resource }: { resource: Resource }) {
  return (
    <GtkLabel numberOfLines={1} className="">
      {resource.name}
      {resource.favorite ? <GtkImage name="star" size={12} className="ml-1" /> : null}
    </GtkLabel>
  );
}
