import { ImageEditor } from '../image/ImageEditor';
import { Launch } from '../wopi';

export default function Image() {
  return <Launch>{(store) => <ImageEditor store={store} />}</Launch>;
}
