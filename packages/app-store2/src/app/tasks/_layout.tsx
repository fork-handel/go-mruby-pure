import { Stack } from 'expo-router';

import { TasksProvider } from '../../tasks/TasksProvider';
import { Launch } from '../../wopi';

/** Tasks is one launch: its screens share the signed-in state, and its dialogs are routes over the list. */
export default function TasksLayout() {
  return (
    <Launch>
      {(store) => (
        <TasksProvider store={store}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name='index' />
            <Stack.Screen name='(dialog)' options={{ presentation: 'transparentModal', animation: 'fade' }} />
          </Stack>
        </TasksProvider>
      )}
    </Launch>
  );
}
