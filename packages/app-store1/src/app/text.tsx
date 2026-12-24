import { TextEditor } from '../text/TextEditor';
import { Launch } from '../wopi';

export default function Text() {
  return <Launch>{(store) => <TextEditor store={store} />}</Launch>;
}
