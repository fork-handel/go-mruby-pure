import {menuArgs} from '@plaatfm/extension-system/menuItem';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import GtkModelButton from '@plaatfm/ui/GtkModelButton';

/**
 * Ported from web-pkg/src/components/ContextActions/ActionMenuItem.vue: one
 * row in an action menu (icon + label), calling the action's handler on tap.
 *
 * Simplified vs. Vue: `FileAction` (src/actions/types.ts) is always a plain
 * `run(ctx)` callback, so there's no route/href/handler branching, no
 * `keepOpen` (a caller that wants the menu to stay open just omits
 * `onDone`), no external image icons, no shortcut hint and no per-action
 * disabled tooltip — this app's FileAction has no `isDisabled`/
 * `disabledTooltip`, only `isEnabled`, which callers already filter through
 * `availableActions` before rendering a row at all.
 */
export default function ActionMenuItem({
    action,
    ctx,
    /** Called after the action runs, e.g. to close the menu it's rendered in. */
    onDone,
}: {
    action: MenuItemExtension;
    ctx: MenuSelection;
    onDone?: () => void;
}) {
    const {request} = useExtensionBus();
    return (
        <GtkModelButton
            testID={action.label}
            label={action.label}
            icon={action.icon ?? 'dot'}
            destructive={action.destructive}
            onPress={async () => {
                await request(action.action, menuArgs(action, ctx));
                onDone?.();
            }}
        />
    );
}
