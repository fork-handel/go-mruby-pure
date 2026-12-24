import { ProxyFrame } from "@/components/proxy/ProxyFrame";
import { Launch } from "@/lib/wopi";

export default function NodeRedRoute() {
  return <Launch>{() => <ProxyFrame host="nodered" title="nodered" />}</Launch>;
}
