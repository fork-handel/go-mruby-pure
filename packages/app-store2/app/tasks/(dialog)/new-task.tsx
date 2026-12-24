import {router} from 'expo-router';

import {createTaskInInbox} from '@/commands/remote/task';
import {useNameForm} from '@/hooks/name_form';
import {getCurrentTasksDbKey} from '@/init/tasks';
import FileNameModal from '@/screens/logged_in/modals/FileNameModal';

/** Quick Add: a title, and the task goes into the Inbox. Form pattern: useNameForm owns values/validation, useFormRequest owns saving/error and closes on success. */
export default function NewTask() {
    const form = useNameForm('', (title) => (title.trim() ? undefined : 'The task is required'));

    function submit() {
        if (!form.check()) return;
        void form.request.send(async () => {
            const result = await createTaskInInbox(getCurrentTasksDbKey(), form.name.trim());
            if (result.error) throw result.error;
            return result.task;
        });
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
