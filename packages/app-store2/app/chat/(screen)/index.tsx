import { Chat } from '@/screens/chat/Chat';
import { useStore } from '@/lib/wopi';

export default function ChatRoute() {
  const store = useStore();
  return <Chat store={store} />;
}
