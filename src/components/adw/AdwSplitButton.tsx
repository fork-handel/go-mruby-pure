import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage, {type IconName} from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {splitButton} from '@/components/adw/gtk';

/**
 * AdwSplitButton - action button with a dropdown arrow.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 */
export type AdwSplitButtonVariant = 'suggested' | 'destructive' | 'flat';

export type AdwSplitButtonProps = {
    label: string;
    icon?: IconName;
    variant?: AdwSplitButtonVariant;
    onPress?: () => void;
    onPressArrow?: () => void;
    className?: string;
    testID?: string;
    arrowTestID?: string;
};

export {splitButton};

export default function AdwSplitButton({
    label,
    icon,
    variant = 'suggested',
    onPress,
    onPressArrow,
    className,
    testID,
    arrowTestID,
}: AdwSplitButtonProps) {
    const styles = splitButton({variant});
    return (
        <GtkBox className={cn(styles.root(), className)}>
            <GtkButton
                variant='plain'
                testID={testID}
                accessibilityRole='button'
                accessibilityLabel={label}
                onPress={onPress}
                className={styles.action()}
            >
                {icon ? <GtkImage name={icon} size={16} className={styles.tint()} /> : null}
                {variant === 'flat' ? null : <GtkLabel className={styles.label()}>{label}</GtkLabel>}
            </GtkButton>
            <GtkBox className={styles.divider()} />
            <GtkButton
                variant='plain'
                testID={arrowTestID}
                accessibilityRole='button'
                accessibilityLabel={`${label} options`}
                onPress={onPressArrow}
                className={styles.arrow()}
            >
                <GtkImage name='chevron-down' size={12} className={styles.tint()} />
            </GtkButton>
        </GtkBox>
    );
}
