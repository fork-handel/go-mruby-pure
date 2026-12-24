import { ProxyFrame } from '../proxy/ProxyFrame';
import { Launch } from '../wopi';

export default function StalwartRoute() {
  return <Launch>{() => <ProxyFrame host='mail' title='stalwart' />}</Launch>;
}
