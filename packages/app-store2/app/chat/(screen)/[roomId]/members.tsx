import { useLocalSearchParams } from "expo-router";

import { RoomMembers } from "@/screens/chat/RoomMembers";

export default function RoomMembersScreenRoute() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  return <RoomMembers roomId={roomId ?? ""} />;
}
