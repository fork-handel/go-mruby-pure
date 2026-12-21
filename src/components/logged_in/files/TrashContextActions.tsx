import ContextActions from '@/components/logged_in/files/ContextActions';
import {TRASH_ACTIONS} from '@/actions/trash';
import type {ActionContext, FileAction} from '@/actions';

/**
 * Port of web-app-files/src/components/Trash/TrashContextActions.vue: the
 * context menu for resources in the Trash view. ContextActions.tsx
 * (web-pkg/ContextActions.vue's port) is already the generic per-resource
 * action-menu renderer used elsewhere in this repo — this is a thin wrapper
 * defaulting its `actions` to TRASH_ACTIONS (actions/trash.ts: restore /
 * delete permanently / empty trash bin) instead of the general ACTIONS
 * catalogue, so trash's action sheet doesn't need to remember to pass that
 * list in every call site.
 */
export default function TrashContextActions({
    context,
    actions = TRASH_ACTIONS,
    onActionRun,
}: {
    context: ActionContext;
    actions?: FileAction[];
    onActionRun?: () => void;
}) {
    return <ContextActions context={context} actions={actions} onActionRun={onActionRun} />;
}
