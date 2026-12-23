import { ProxyFrame } from '../proxy/ProxyFrame';
import { Launch } from '../wopi';

export default function NodeRedRoute() {
  return <Launch>{() => <ProxyFrame host='nodered' title='nodered' />}</Launch>;
}
