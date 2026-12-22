import {APP_FILES_TRASH_BATCH_ACTIONS} from '@plaatfm/extension-system/extension-points';
import ContextActions from '@/screens/logged_in/files/ContextActions';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';

/**
 * Port of web-app-files/src/components/Trash/TrashContextActions.vue: the
 * actions for the selection in the Trash view, read from
 * `app.files.trash-batch-actions`.
 */
export default function TrashContextActions({
    context,
    onActionRun,
}: {
    context: MenuSelection;
    onActionRun?: () => void;
}) {
    return <ContextActions context={context} point={APP_FILES_TRASH_BATCH_ACTIONS} onActionRun={onActionRun} />;
}
