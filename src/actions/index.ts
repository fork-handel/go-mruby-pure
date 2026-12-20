import {FILE_ACTIONS, openWithActions} from '@/actions/files';
import type {ActionContext, FileAction} from '@/actions/types';

/**
 * Every action a resource can offer: the ported `useFileActionsX` catalogue
 * (actions/files.ts) plus the "Open with" entries each app's `appInfo` claims
 * contribute (extension-system/apps). The second group is resolved on every call rather
 * than once, because external apps register only after /app/list answers.
 *
 * Host components should not normally use this: OpenCloud's hosts ask the
 * extension registry for the actions at their own extension point
 * (`useActionsAt` in extensions/actions.ts, web's `getExtensionActions`), and
 * so do this port's. This stays for the few callers that genuinely want the
 * whole catalogue — EmbedActions picking one action out by id, for instance.
 */
export function allActions(): FileAction[] {
    return [...FILE_ACTIONS, ...openWithActions()];
}

/** The actions applicable to the current selection, in display order. */
export function availableActions(ctx: ActionContext, actions: FileAction[] = allActions()) {
    return actions.filter((a) => a.isEnabled(ctx)).sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
}

export * from '@/actions/types';
