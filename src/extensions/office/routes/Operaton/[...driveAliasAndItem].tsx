import WopiApp from "@/extension-system/external-wopi/components/WopiApp";

/**
 * The Operaton modeler, behind the provider name `/app/list` reports it under -- which is the
 * collaboration service's COLLABORATION_APP_NAME, and the reason that value has to be one
 * token with no spaces: it is this directory's name.
 *
 * A BPMN, DMN or form file rather than a document, but nothing here needs to know that. The
 * provider claims its own extensions in its discovery document, the modeler decides which of
 * its three editors opens a file by parsing it, and this side is the same WOPI session either
 * way: `/app/open` for a url and a token, then a frame.
 */
export default function OperatonModel() {
  return <WopiApp provider="Operaton" />;
}
