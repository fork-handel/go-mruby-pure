import {APP_FILES_TRASH_QUICK_ACTIONS} from '@plaatfm/extension-system/extension-points';
import QuickActions from '@/components/logged_in/files/QuickActions';
import type {Resource} from '@/api/rest/webdav';
import type {ActionContext} from '@/actions';

/**
 * Port of web-app-files/src/components/Trash/TrashQuickActions.vue: per-row
 * quick-action buttons for a trashed resource, read from
 * `app.files.trash-quick-actions`.
 */
export default function TrashQuickActions({
    resource,
    context,
}: {
    resource: Resource;
    context: Omit<ActionContext, 'resources'>;
}) {
    return <QuickActions resource={resource} context={context} point={APP_FILES_TRASH_QUICK_ACTIONS} />;
}
