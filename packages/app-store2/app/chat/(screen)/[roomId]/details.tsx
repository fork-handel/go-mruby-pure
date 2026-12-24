import { useLocalSearchParams } from "expo-router";

import { RoomDetails } from "@/screens/chat/RoomDetails";

export default function RoomDetailsScreenRoute() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  return <RoomDetails roomId={roomId ?? ""} />;
}
