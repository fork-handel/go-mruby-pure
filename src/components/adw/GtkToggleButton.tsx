import {type PressableProps} from 'react-native';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage, {type IconName} from '@/components/adw/GtkImage';
import {button} from '@/components/adw/gtk';
import {cn} from '@/lib/cn';
import {toggleButton} from '@/components/adw/gtk';

export {toggleButton};

export default function GtkToggleButton({
    icon,
    checked = false,
    linked = false,
    className,
    ...rest
}: {
    icon: IconName;
    checked?: boolean;
    linked?: boolean;
    className?: string;
} & PressableProps) {
    const styles = toggleButton({linked, checked});
    return (
        <GtkButton
            accessibilityRole='button'
            accessibilityState={{selected: checked}}
            data-checked={checked}
            className={cn(styles.root(), className)}
            {...rest}
        >
            <GtkImage name={icon} size={17} className={styles.icon()} />
        </GtkButton>
    );
}
