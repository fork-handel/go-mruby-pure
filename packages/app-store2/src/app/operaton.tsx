import { ProxyFrame } from '../proxy/ProxyFrame';
import { Launch } from '../wopi';

export default function OperatonRoute() {
  return <Launch>{() => <ProxyFrame host='operaton' title='operaton' />}</Launch>;
}
