import {
    useExtensionPoint,
    GLOBAL_FILES_CONTEXT_ACTIONS,
    GLOBAL_FILES_DEFAULT_ACTION_FALLBACK,
} from '@plaatfm/extension-system/extension-points';
import ActionMenuDropItem from '@/components/logged_in/files/ActionMenuDropItem';
import ActionMenuItem from '@/components/logged_in/files/ActionMenuItem';
import {availableActions, type ActionContext, type FileAction} from '@/actions';
import {openWithActions} from '@/actions/files';
import {openDefaultApp} from '@/components/logged_in/files/sheets';
import GtkBox from '@plaatfm/ui/GtkBox';

/**
 * Ported from web-pkg/src/components/FilesList/ContextActions.vue: the
 * content of a resource's context menu.
 *
 * Web assembles primary/secondary/tertiary/quaternary sections plus an
 * "Open with..." flyout from an extension registry (ContextActions.vue's
 * menuItemsPrimary/menuItemsPrimaryDrop, rendered via ActionMenuDropItem.vue).
 * Categories come from the registration site (extensions/files.ts), as they
 * do in web, and this splits on the one that changes the layout: 'primary'
 * actions go under a single "Open with..." flyout via ActionMenuDropItem.tsx,
 * everything else lists inline.
 */
export default function ContextActions({
    context,
    actions,
    onActionRun,
}: {
    context: ActionContext;
    /** Defaults to whatever is registered at `global.files.context-actions`. */
    actions?: FileAction[];
    /** Called after any action runs, e.g. to close the menu hosting this. */
    onActionRun?: () => void;
}) {
    // ContextActions.vue:16-22 — the point's actions plus the "Open with"
    // entries the apps' `appInfo` claims contribute.
    const {action: fromPoint} = useExtensionPoint(GLOBAL_FILES_CONTEXT_ACTIONS);
    const {action: fallbackActions} = useExtensionPoint(GLOBAL_FILES_DEFAULT_ACTION_FALLBACK);
    const applicable = availableActions(context, actions ?? [...fromPoint, ...openWithActions()]);

    if (applicable.length === 0) return null;

    const openWith = applicable.filter((action) => action.category === 'primary');
    const rest = applicable.filter((action) => action.category !== 'primary');

    // Web's menuItemsPrimary: one generic "Open" delegating to the default
    // action (shortcut target for .url, else first app claim, else fallback).
    const openAction: FileAction = {
        id: 'open-default',
        label: 'Open',
        icon: 'eye',
        category: 'primary',
        isEnabled: () => true,
        run: async (ctx) => {
            const resource = ctx.resources[0];
            if (openDefaultApp(resource, ctx.drive?.driveAlias, ctx.driveId)) return;
            const fallback = availableActions(ctx, fallbackActions)[0];
            if (fallback) await fallback.run(ctx);
        },
    };

    return (
        <GtkBox>
            {openWith.length > 0 ? (
                <>
                    <ActionMenuItem action={openAction} ctx={context} onDone={onActionRun} />
                    <ActionMenuDropItem label='Open with...' actions={openWith} ctx={context} onDone={onActionRun} />
                </>
            ) : null}
            {rest.map((action) => (
                <ActionMenuItem key={action.id} action={action} ctx={context} onDone={onActionRun} />
            ))}
        </GtkBox>
    );
}
