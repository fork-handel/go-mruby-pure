import type {ReactNode, Ref} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkCheckButton from '@/components/adw/GtkCheckButton';
import {cn} from '@/lib/cn';
import {columnViewRow} from '@/components/adw/gtk';

export {columnViewRow};

/**
 * One row: no separator, no cell borders -- the row floats on the window and
 * only hover and selection paint. The cells are the caller's children, so a
 * row can hold anything a cell needs, not just text.
 */
export default function GtkColumnViewRow({
    children,
    selected = false,
    condensed = false,
    selectable = false,
    selectLabel,
    onPress,
    onLongPress,
    onDoubleClick,
    onToggleSelect,
    ref,
    className,
    testID,
}: {
    children: ReactNode;
    selected?: boolean;
    condensed?: boolean;
    selectable?: boolean;
    selectLabel?: string;
    onPress?: () => void;
    onLongPress?: () => void;
    onDoubleClick?: () => void;
    onToggleSelect?: () => void;
    /** The host node, for the web-only drag wiring callers do themselves. */
    ref?: Ref<unknown>;
    className?: string;
    testID?: string;
}) {
    const styles = columnViewRow({condensed});
    return (
        <GtkButton
            variant='plain'
            testID={testID}
            ref={ref as never}
            onPress={onPress}
            onLongPress={onLongPress}
            onDoubleClick={onDoubleClick}
            data-selected={selected}
            className={cn(styles.root(), className)}
        >
            {selectable ? (
                <GtkBox className={styles.select()}>
                    <GtkCheckButton passive checked={selected} label={selectLabel ?? ''} />
                </GtkBox>
            ) : null}
            {children}
        </GtkButton>
    );
}
