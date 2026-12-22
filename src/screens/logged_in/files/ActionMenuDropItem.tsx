import {useState} from 'react';
import ActionMenuItem from '@/screens/logged_in/files/ActionMenuItem';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Ported from web-pkg/src/components/ContextActions/ActionMenuDropItem.vue:
 * a menu row that opens a flyout submenu of further actions (web uses it for
 * the "Open with..." section, `hover`-triggered via `<oc-drop>`).
 *
 * There is no hover on a touchscreen and nesting an RN `Modal` inside another
 * one is fragile, so this instead expands in place: tapping the row toggles
 * an indented sub-list of `ActionMenuItem`s, rendered directly below it in
 * the same menu rather than in a flyout.
 */
export default function ActionMenuDropItem({
    label,
    actions,
    ctx,
    onDone,
}: {
    label: string;
    actions: MenuItemExtension[];
    ctx: MenuSelection;
    onDone?: () => void;
}) {
    const [expanded, setExpanded] = useState(false);

    if (actions.length === 0) return null;

    return (
        <GtkBox>
            <GtkButton
                accessibilityRole='button'
                accessibilityLabel={label}
                onPress={() => setExpanded((v) => !v)}
                className='w-full flex-row items-center justify-between gap-2 px-2 py-2'
            >
                <GtkLabel className=''>{label}</GtkLabel>
                <GtkImage name={expanded ? 'chevron-down' : 'chevron-right'} className='' />
            </GtkButton>
            {expanded ? (
                <GtkBox className='ml-3 border-l pl-2'>
                    {actions.map((action) => (
                        <ActionMenuItem key={action.id} action={action} ctx={ctx} onDone={onDone} />
                    ))}
                </GtkBox>
            ) : null}
        </GtkBox>
    );
}
