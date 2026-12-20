import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import {radioButton} from '@/components/adw/gtk';
import {cn} from '@/lib/cn';

export default function GtkRadioButton({
    checked,
    label,
    disabled = false,
    onPress,
    className,
}: {
    checked: boolean;
    label: string;
    disabled?: boolean;
    onPress: () => void;
    className?: string;
}) {
    const styles = radioButton();
    return (
        <GtkButton
            variant='plain'
            accessibilityRole='radio'
            accessibilityState={{checked}}
            // RN-web drops accessibilityState.checked on Pressable, so the
            // DOM state needs the explicit prop (FilmstripItem precedent).
            aria-checked={checked}
            accessibilityLabel={label}
            disabled={disabled}
            onPress={onPress}
            className={cn(styles.root(), className)}
        >
            <GtkBox data-checked={checked} className={styles.box()}>
                {checked ? <GtkBox className={styles.dot()} /> : null}
            </GtkBox>
        </GtkButton>
    );
}
