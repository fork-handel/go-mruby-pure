import {isEnabled, menuArgs} from '@/extensions/menuItem';
import {GLOBAL_FILES_BATCH_ACTIONS, type PointIdOf} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useAnchor} from '@plaatfm/ui/Popover';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import AdwSplitButton from '@plaatfm/ui/AdwSplitButton';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkModelButton from '@plaatfm/ui/GtkModelButton';
import GtkPopoverMenu from '@plaatfm/ui/GtkPopoverMenu';
import GtkImage from '@plaatfm/ui/GtkImage';
import {cn} from '@plaatfm/ui/cn';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * BatchActions.vue: the row of applicable actions for the current selection.
 * The destructive ones collapse into one split button — Delete runs the safe
 * action, the arrow offers the permanent one — so the irreversible choice is
 * never the one sitting under the cursor.
 */
export default function BatchActions({
    context,
    point = GLOBAL_FILES_BATCH_ACTIONS,
    compact = false,
    onActionRun,
}: {
    context: MenuSelection;
    /** The point to read; defaults to `global.files.batch-actions`. */
    point?: PointIdOf<'menuItem'>;
    compact?: boolean;
    onActionRun?: () => void;
}) {
    const {menuItem: fromPoint} = useExtensionPoint(point);
    const {request} = useExtensionBus();
    const applicable = fromPoint
        .filter((item) => isEnabled(item, context))
        .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
    const menu = useAnchor();

    if (applicable.length === 0) return null;

    const destructive = applicable.filter((a) => a.destructive);
    const rest = applicable.filter((a) => !a.destructive);
    // The reversible one leads; "permanently"/"empty" go behind the arrow.
    const primary = destructive.find((a) => !/permanent|empty/i.test(a.id)) ?? destructive[0];
    const behindArrow = destructive.filter((a) => a !== primary);

    const run = async (action: MenuItemExtension) => {
        menu.close();
        await request(action.action, menuArgs(action, context));
        onActionRun?.();
    };

    return (
        <GtkBox className='flex-row items-center gap-2'>
            {rest.map((action) => (
                <GtkButton
                    key={action.id}
                    testID={action.label}
                    flat
                    accessibilityRole='button'
                    accessibilityLabel={action.label}
                    onPress={() => void run(action)}
                    className='h-8 flex-row items-center gap-2 px-3'
                >
                    <GtkImage name={action.icon ?? 'dot'} size={16} className='' />
                    {compact ? null : <GtkLabel className=''>{action.label}</GtkLabel>}
                </GtkButton>
            ))}

            {primary ? (
                <GtkBox ref={menu.ref} collapsable={false}>
                    {behindArrow.length ? (
                        <AdwSplitButton
                            variant='destructive'
                            testID={primary.label}
                            label={compact ? '' : primary.label}
                            icon={primary.icon ?? 'trash-2'}
                            onPress={() => void run(primary)}
                            onPressArrow={menu.open}
                        />
                    ) : (
                        <GtkButton
                            flat
                            testID={primary.label}
                            accessibilityRole='button'
                            accessibilityLabel={primary.label}
                            onPress={() => void run(primary)}
                            className={cn('h-8 flex-row items-center gap-2 px-3', '')}
                        >
                            <GtkImage name={primary.icon ?? 'dot'} size={16} className='' />
                            {compact ? null : <GtkLabel className=''>{primary.label}</GtkLabel>}
                        </GtkButton>
                    )}

                    <GtkPopoverMenu anchor={menu.anchor} onClose={menu.close}>
                        {behindArrow.map((action) => (
                            <GtkModelButton
                                key={action.id}
                                testID={action.label}
                                label={action.label}
                                onPress={() => void run(action)}
                            />
                        ))}
                    </GtkPopoverMenu>
                </GtkBox>
            ) : null}
        </GtkBox>
    );
}
