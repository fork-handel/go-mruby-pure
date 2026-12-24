import { ProxyFrame } from "@/components/proxy/ProxyFrame";
import { Launch } from "@/lib/wopi";

export default function OperatonRoute() {
  return (
    <Launch>{() => <ProxyFrame host="operaton" title="operaton" />}</Launch>
  );
}
