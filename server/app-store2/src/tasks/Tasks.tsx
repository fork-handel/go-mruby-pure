import { ScrollView, View } from 'react-native';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import { Notice } from '../wopi';
import { TaskRow } from './TaskRow';
import { useTasks } from './useTasks';

/** Tasks: the signed-in user's Vikunja projects and their tasks. */
export function Tasks({ token }: { token: string }) {
  const { projects, project, setProject, tasks, draft, setDraft, add, toggle, remove, error, ready } = useTasks(token);

  if (error && !ready) return <Notice title='Tasks' description={error} />;
  if (!ready) return null;

  return (
    <ScrollView className='flex-1 bg-window-bg-color' contentContainerClassName='items-center p-6'>
      <AdwClamp>
        <View className='mb-4 flex-row flex-wrap gap-2'>
          {projects.map((p) => (
            <GtkButton key={p.id} variant={p.id === project ? 'suggested-action' : undefined} onPress={() => setProject(p.id)}>
              <GtkLabel>{p.title}</GtkLabel>
            </GtkButton>
          ))}
        </View>
        <View className='mb-4 flex-row gap-2'>
          <GtkEntry
            className='flex-1'
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={add}
            placeholder='What needs doing?'
            accessibilityLabel='New task'
          />
          <GtkButton variant='suggested-action' onPress={add}>
            <GtkLabel>Add</GtkLabel>
          </GtkButton>
        </View>
        {error ? <GtkLabel>{error}</GtkLabel> : null}
        <AdwPreferencesGroup title={projects.find((p) => p.id === project)?.title ?? 'Tasks'}>
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} onToggle={() => toggle(task)} onRemove={() => remove(task)} />
          ))}
        </AdwPreferencesGroup>
      </AdwClamp>
    </ScrollView>
  );
}
