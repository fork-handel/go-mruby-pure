import { useState } from 'react';
import { View } from 'react-native';
import AdwDialog from '@plaatfm/ui/AdwDialog';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** Quick Add: a title, and the task goes into the Inbox. */
export function NewTask({ onAdd, onClose }: { onAdd: (title: string) => void; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const submit = () => title.trim() && onAdd(title.trim());

  return (
    <AdwDialog title='Add task' onClose={onClose}>
      <View className='gap-3 p-4'>
        <GtkEntry value={title} onChangeText={setTitle} onSubmitEditing={submit} placeholder='Buy oat milk' accessibilityLabel='Task' autoFocus />
        <View className='flex-row justify-end gap-2'>
          <GtkButton onPress={onClose}>
            <GtkLabel>Cancel</GtkLabel>
          </GtkButton>
          <GtkButton variant='suggested-action' onPress={submit}>
            <GtkLabel>Add task</GtkLabel>
          </GtkButton>
        </View>
      </View>
    </AdwDialog>
  );
}
