import { useLocalSearchParams } from 'expo-router';

import { LabelTasks } from '@/screens/tasks/LabelTasks';

export default function LabelRoute() {
  const { labelId } = useLocalSearchParams<{ labelId: string }>();
  return <LabelTasks labelId={labelId ?? ''} />;
}
