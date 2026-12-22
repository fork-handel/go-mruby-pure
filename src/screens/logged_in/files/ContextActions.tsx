import {isEnabled, menuArgs} from '@/extensions/menuItem';
import {GLOBAL_FILES_CONTEXT_ACTIONS, GLOBAL_FILES_DEFAULT_ACTION_FALLBACK, type PointIdOf} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import ActionMenuDropItem from '@/screens/logged_in/files/ActionMenuDropItem';
import ActionMenuItem from '@/screens/logged_in/files/ActionMenuItem';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import {useFileClaims} from '@/hooks/apps';
import {openDefaultApp} from '@/screens/logged_in/files/sheets';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkModelButton from '@plaatfm/ui/GtkModelButton';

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
    point = GLOBAL_FILES_CONTEXT_ACTIONS,
    onActionRun,
}: {
    context: MenuSelection;
    /** The point to read; defaults to `global.files.context-actions`. */
    point?: PointIdOf<'menuItem'>;
    /** Called after any action runs, e.g. to close the menu hosting this. */
    onActionRun?: () => void;
}) {
    // ContextActions.vue:16-22 — the point's actions plus the "Open with"
    // entries the apps' `appInfo` claims contribute.
    const {menuItem: fromPoint} = useExtensionPoint(point);
    const {menuItem: fallbackActions} = useExtensionPoint(GLOBAL_FILES_DEFAULT_ACTION_FALLBACK);
    const {request} = useExtensionBus();
    const claims = useFileClaims();
    const applicable = fromPoint
        .filter((item) => isEnabled(item, context))
        .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));

    if (applicable.length === 0) return null;

    const openWith = applicable.filter((action) => action.category === 'primary');
    const rest = applicable.filter((action) => action.category !== 'primary');

    // Web's menuItemsPrimary: one generic "Open" delegating to the default
    // action (shortcut target for .url, else first app claim, else fallback).
    const open = async () => {
        const resource = context.resources[0];
        if (openDefaultApp(context.serverUrl, claims, resource, context.drive?.driveAlias, context.driveId)) return;
        const fallback = fallbackActions
            .filter((item) => isEnabled(item, context))
            .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))[0];
        if (fallback) await request(fallback.action, menuArgs(fallback, context));
        onActionRun?.();
    };

    return (
        <GtkBox>
            {openWith.length > 0 ? (
                <>
                    <GtkModelButton testID='Open' label='Open' icon='eye' onPress={() => void open()} />
                    <ActionMenuDropItem label='Open with...' actions={openWith} ctx={context} onDone={onActionRun} />
                </>
            ) : null}
            {rest.map((action) => (
                <ActionMenuItem key={action.id} action={action} ctx={context} onDone={onActionRun} />
            ))}
        </GtkBox>
    );
}
