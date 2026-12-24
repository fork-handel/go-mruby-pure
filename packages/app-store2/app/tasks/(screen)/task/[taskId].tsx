import { useLocalSearchParams } from 'expo-router';

import { TaskDetail } from '@/screens/tasks/TaskDetail';

export default function TaskRoute() {
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  return <TaskDetail taskId={taskId ?? ''} />;
}
