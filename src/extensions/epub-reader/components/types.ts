/**
 * epubjs's NavItem, trimmed to what these components read. epubjs is not an
 * installed dependency (see ReaderView.tsx) so this is a plain local type
 * rather than an import from "epubjs".
 */
export type Chapter = {
  id: string;
  label: string;
  href: string;
};
