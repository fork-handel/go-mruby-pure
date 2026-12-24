import { useLocalSearchParams } from 'expo-router';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';

/**
 * One Matrix room conversation (route scaffold).
 * TODO: hoist MatrixUiProvider/MatrixSession from screens/chat/Chat.tsx into
 * app/chat/_layout.tsx so this route can render ConversationScreen inside the
 * shared session; until then the room flow lives behind the index screen.
 */
export default function ChatRoomRoute() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();

  return <AdwStatusPage title={roomId ?? 'Room'} description='Room conversation route — session providers not hoisted yet.' />;
}
