import {APP_FILES_TRASH_BATCH_ACTIONS} from '@plaatfm/extension-system/extension-points';
import ContextActions from '@/components/logged_in/files/ContextActions';
import type {ActionContext} from '@/actions';

/**
 * Port of web-app-files/src/components/Trash/TrashContextActions.vue: the
 * actions for the selection in the Trash view, read from
 * `app.files.trash-batch-actions`.
 */
export default function TrashContextActions({
    context,
    onActionRun,
}: {
    context: ActionContext;
    onActionRun?: () => void;
}) {
    return <ContextActions context={context} point={APP_FILES_TRASH_BATCH_ACTIONS} onActionRun={onActionRun} />;
}
