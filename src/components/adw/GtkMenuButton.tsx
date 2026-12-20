import {type PressableProps} from 'react-native';
import GtkButton from '@/components/adw/GtkButton';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkImage, {type IconName} from '@/components/adw/GtkImage';
import {cn} from '@/lib/cn';
import {menuButton} from '@/components/adw/gtk';

export {menuButton};

export default function GtkMenuButton({
    icon = 'menu',
    label,
    open = false,
    className,
    ...rest
}: {
    icon?: IconName | null;
    label?: string;
    open?: boolean;
    className?: string;
} & PressableProps) {
    const styles = menuButton({hasLabel: !!label});
    return (
        <GtkButton
            variant='plain'
            accessibilityRole='button'
            accessibilityState={{expanded: open}}
            data-open={open}
            className={cn(styles.root(), className)}
            {...rest}
        >
            {icon ? <GtkImage name={icon} size={17} className={styles.icon()} /> : null}
            {label ? <GtkLabel className={styles.label()}>{label}</GtkLabel> : null}
            {label ? <GtkImage name='chevron-down' size={11} className={styles.chevron()} /> : null}
        </GtkButton>
    );
}
