import { Chat } from '../chat/Chat';
import { Launch } from '../wopi';

export default function ChatRoute() {
  return <Launch>{(store) => <Chat store={store} />}</Launch>;
}
