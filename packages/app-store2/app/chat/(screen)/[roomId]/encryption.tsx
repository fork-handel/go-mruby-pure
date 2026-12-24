import { useLocalSearchParams } from "expo-router";

import { RoomEncryption } from "@/screens/chat/RoomEncryption";

export default function RoomEncryptionScreenRoute() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  return <RoomEncryption roomId={roomId ?? ""} />;
}
