import {useExtensionPoint, APP_FILES_QUICK_ACTIONS} from '@plaatfm/extension-system/extension-points';
import type {Resource} from '@/api/rest/webdav';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import type {ActionContext} from '@/actions';
import type {PointIdOf} from '@plaatfm/extension-system/extension-points';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * QuickActions.vue: per-row action buttons, taken from the
 * `app.files.quick-actions` extension point rather than the whole catalogue —
 * web registers exactly two there (collaborator and quicklink). A caller may
 * still pass an explicit `actions` set, as the trash view does.
 */
export default function QuickActions({
    resource,
    context,
    actions,
    point = APP_FILES_QUICK_ACTIONS,
}: {
    resource: Resource;
    /** Everything `ActionContext` needs except `resources`, which is fixed to `[resource]`. */
    context: Omit<ActionContext, 'resources'>;
    actions?: MenuItemExtension[];
    /** The point the row's buttons come from; the table's own actions use another. */
    point?: PointIdOf<'menuItem'>;
}) {
    const ctx: ActionContext = {...context, resources: [resource]};
    const {menuItem: fromPoint} = useExtensionPoint(point);
    const {request} = useExtensionBus();
    const applicable = [...(actions ?? fromPoint)].sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));

    if (applicable.length === 0) return null;

    return (
        <GtkBox className='flex-row'>
            {applicable.map((action) => (
                <GtkButton
                    key={action.action}
                    testID={action.label}
                    flat
                    accessibilityRole='button'
                    accessibilityLabel={action.label}
                    onPress={() => request(action.action, [ctx])}
                    className='ml-1 p-1'
                >
                    <GtkImage name={action.icon ?? 'dot'} className='' />
                </GtkButton>
            ))}
        </GtkBox>
    );
}
