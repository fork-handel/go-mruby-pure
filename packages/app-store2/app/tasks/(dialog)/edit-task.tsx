import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Edit-task dialog (scaffold).
 * Params (implementation): { taskId } — task observed via queries/servers/task.
 * Fields (implementation): title, description, due/start/end dates, priority,
 * repeat_after/mode, is_favorite, labels — submitted via commands/remote/task.updateTask.
 */
export default function EditTaskDialog() {
    return (
        <FormDialog
            heading='Edit task'
            confirmLabel='Save'
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/edit-task');
            }}
            onCancel={() => router.back()}
        />
    );
}
