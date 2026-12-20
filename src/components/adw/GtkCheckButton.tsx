import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import {selection} from '@/components/adw/gtk';
import {cn} from '@/lib/cn';
import GtkButton from '@/components/adw/GtkButton';
import {checkButton} from '@/components/adw/gtk';

export {checkButton};

/** Adwaita's check button, plus the indeterminate state a select-all header needs. */
export default function GtkCheckButton({
    checked,
    indeterminate = false,
    label,
    disabled = false,
    onPress,
    passive = false,
    className,
    testID,
}: {
    checked: boolean;
    indeterminate?: boolean;
    label: string;
    disabled?: boolean;
    onPress?: () => void;
    /**
     * Visual-only checkbox for rows whose own tap already toggles: a nested
     * Pressable would fire its onPress AND the row's tap handler for one
     * click, toggling twice (select then instantly deselect).
     */
    passive?: boolean;
    className?: string;
    testID?: string;
}) {
    const on = checked || indeterminate;
    const styles = checkButton();
    const mark = (
        <GtkBox data-checked={on} className={styles.box()}>
            {indeterminate ? (
                <GtkBox className={styles.mark()} />
            ) : checked ? (
                <GtkImage name='check' size={13} className={styles.icon()} />
            ) : null}
        </GtkBox>
    );

    if (passive) {
        return (
            <GtkBox
                testID={testID}
                accessibilityRole='checkbox'
                accessibilityState={{checked: indeterminate ? 'mixed' : checked}}
                aria-checked={indeterminate ? 'mixed' : checked}
                accessibilityLabel={label}
                className={cn(styles.root(), className)}
            >
                {mark}
            </GtkBox>
        );
    }

    return (
        <GtkButton
            variant='plain'
            testID={testID}
            accessibilityRole='checkbox'
            accessibilityState={{checked: indeterminate ? 'mixed' : checked}}
            // RN-web drops accessibilityState.checked on Pressable, so the
            // DOM state needs the explicit prop (FilmstripItem precedent).
            aria-checked={indeterminate ? 'mixed' : checked}
            accessibilityLabel={label}
            disabled={disabled}
            onPress={onPress}
            className={cn(styles.root(), className)}
        >
            {mark}
        </GtkButton>
    );
}
