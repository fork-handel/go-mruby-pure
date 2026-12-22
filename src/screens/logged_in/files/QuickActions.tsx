import {isEnabled, menuArgs} from '@/extensions/menuItem';
import {APP_FILES_QUICK_ACTIONS} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import type {PointIdOf} from '@plaatfm/extension-system/extension-points';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * QuickActions.vue: per-row action buttons, taken from the
 * `app.files.quick-actions` extension point rather than the whole catalogue —
 * web registers exactly two there (collaborator and quicklink).
 */
export default function QuickActions({
    resource,
    context,
    point = APP_FILES_QUICK_ACTIONS,
}: {
    resource: Resource;
    /** Everything `MenuSelection` needs except `resources`, which is fixed to `[resource]`. */
    context: Omit<MenuSelection, 'resources'>;
    /** The point the row's buttons come from; the table's own actions use another. */
    point?: PointIdOf<'menuItem'>;
}) {
    const ctx: MenuSelection = {...context, resources: [resource]};
    const {menuItem: fromPoint} = useExtensionPoint(point);
    const {request} = useExtensionBus();
    const applicable = fromPoint
        .filter((item) => isEnabled(item, ctx))
        .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));

    if (applicable.length === 0) return null;

    return (
        <GtkBox className='flex-row'>
            {applicable.map((action) => (
                <GtkButton
                    key={action.id}
                    testID={action.label}
                    flat
                    accessibilityRole='button'
                    accessibilityLabel={action.label}
                    onPress={() => request(action.action, menuArgs(action, ctx))}
                    className='ml-1 p-1'
                >
                    <GtkImage name={action.icon ?? 'dot'} className='' />
                </GtkButton>
            ))}
        </GtkBox>
    );
}
