import { router } from 'expo-router';

import { useNameForm } from '@/hooks/name_form';
import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import { useTasksContext } from '../../../tasks/TasksProvider';

/** Quick Add: a title, and the task goes into the Inbox. */
export default function NewTask() {
  const tasks = useTasksContext();
  const form = useNameForm('', (title) => (title.trim() ? undefined : 'The task is required'));

  function submit() {
    if (!form.check()) return;
    void form.request.send(() => tasks.add(form.name.trim()));
  }

  return (
    <FileNameModal
      heading='Add task'
      label='Task'
      confirmLabel='Add task'
      placeholder='Buy oat milk'
      name={form.name}
      fieldError={form.fieldError}
      canSave={form.canSave}
      saving={form.request.saving}
      error={form.request.error}
      onChange={form.setName}
      onSubmit={submit}
      onCancel={() => router.back()}
    />
  );
}
