import WopiApp from "@/extension-system/external-wopi/components/WopiApp";

/**
 * Collabora, behind the provider name `/app/list` reports it under. The
 * segment is literal because the route tree is literal -- a second provider
 * means a second file beside this one, not a dynamic segment that swallows
 * every unmatched path.
 */
export default function OfficeDocument() {
  return <WopiApp provider="Office" />;
}
