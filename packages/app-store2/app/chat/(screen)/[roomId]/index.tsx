import { useLocalSearchParams, useRouter } from "expo-router";

import { ConversationScreen } from "@/screens/chat/ConversationScreen";

export default function ChatRoomRoute() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const router = useRouter();
  return (
    <ConversationScreen
      roomId={roomId ?? ""}
      onBack={() => router.back()}
    />
  );
}
