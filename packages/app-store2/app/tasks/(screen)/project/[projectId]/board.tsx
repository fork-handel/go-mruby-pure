import { useLocalSearchParams } from "expo-router";

import { ProjectBoard } from "@/screens/tasks/ProjectBoard";

export default function ProjectBoardRoute() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  return <ProjectBoard projectId={projectId ?? ""} />;
}
