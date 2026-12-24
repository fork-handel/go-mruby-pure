import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';

import { Launch } from '../wopi';

export default function StoreTwo() {
  return <Launch>{() => <AdwStatusPage title='StoreTwo' description='A regular app (store-two).' />}</Launch>;
}
