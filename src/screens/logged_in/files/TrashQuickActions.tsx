import {APP_FILES_TRASH_QUICK_ACTIONS} from '@plaatfm/extension-system/extension-points';
import QuickActions from '@/screens/logged_in/files/QuickActions';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';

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
    context: Omit<MenuSelection, 'resources'>;
}) {
    return <QuickActions resource={resource} context={context} point={APP_FILES_TRASH_QUICK_ACTIONS} />;
}
