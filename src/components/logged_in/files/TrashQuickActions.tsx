import {useExtensionPoint, APP_FILES_TRASH_QUICK_ACTIONS} from '@plaatfm/extension-system/extension-points';
import QuickActions from '@/components/logged_in/files/QuickActions';
import type {Resource} from '@/api/rest/webdav';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import type {ActionContext} from '@/actions';

/**
 * Port of web-app-files/src/components/Trash/TrashQuickActions.vue: per-row
 * quick-action buttons for a trashed resource. QuickActions.tsx (the
 * non-trash equivalent) is already generic over `actions` — this is a thin
 * wrapper pointing it at `app.files.trash-quick-actions` instead of the
 * general quick-actions point, so trash rows don't need to pass a list in
 * every call site.
 */
export default function TrashQuickActions({
    resource,
    context,
    actions,
}: {
    resource: Resource;
    context: Omit<ActionContext, 'resources'>;
    actions?: MenuItemExtension[];
}) {
    const {menuItem: fromPoint} = useExtensionPoint(APP_FILES_TRASH_QUICK_ACTIONS);
    return <QuickActions resource={resource} context={context} actions={actions ?? fromPoint} />;
}
