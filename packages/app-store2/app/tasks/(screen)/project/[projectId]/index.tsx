import { useLocalSearchParams } from "expo-router";

import { ProjectTasks } from "@/screens/tasks/ProjectTasks";

export default function ProjectRoute() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  return <ProjectTasks projectId={projectId ?? ""} />;
}
