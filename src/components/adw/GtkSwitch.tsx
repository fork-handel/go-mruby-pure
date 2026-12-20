import {Pressable} from 'react-native';
import GtkBox from '@/components/adw/GtkBox';
import {gtkSwitch} from '@/components/adw/gtk';

export {gtkSwitch};

/**
 * Adwaita-style switch. A custom control (not RN Switch) so it matches the
 * Adwaita trough/knob styling on both native and web.
 */
export default function GtkSwitch({
    value,
    onValueChange,
    disabled,
    accessibilityLabel,
}: {
    value: boolean;
    onValueChange?: (next: boolean) => void;
    disabled?: boolean;
    accessibilityLabel?: string;
}) {
    const styles = gtkSwitch({checked: value, disabled});
    return (
        <Pressable
            accessibilityRole='switch'
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{checked: value, disabled}}
            // RN-web drops accessibilityState.checked on Pressable, so the
            // DOM state needs the explicit prop (FilmstripItem precedent).
            aria-checked={value}
            disabled={disabled}
            onPress={() => onValueChange?.(!value)}
            className={styles.root()}
        >
            <GtkBox className={styles.knob()} />
        </Pressable>
    );
}
