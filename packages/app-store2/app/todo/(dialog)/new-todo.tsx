import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * New-todo dialog (scaffold) — the dialog-route form of the inline draft
 * entry on the todo screen (mirrors tasks/(dialog)/new-task).
 * Submit (implementation): commands/local/todo.addItem once todo moves to WatermelonDB.
 */
export default function NewTodoDialog() {
    return (
        <FormDialog
            heading='New item'
            confirmLabel='Add'
            onSubmit={() => {
                throw new Error('Not implemented: todo/(dialog)/new-todo');
            }}
            onCancel={() => router.back()}
        />
    );
}
