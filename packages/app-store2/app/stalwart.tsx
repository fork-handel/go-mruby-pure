import { ProxyFrame } from '@/components/proxy/ProxyFrame';
import { Launch } from '@/lib/wopi';

export default function StalwartRoute() {
  return <Launch>{() => <ProxyFrame host='mail' title='stalwart' />}</Launch>;
}
