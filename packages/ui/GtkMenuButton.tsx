import {type PressableProps} from 'react-native';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import {cn} from '@plaatfm/ui/cn';
import {menuButton} from '@plaatfm/ui/gtk';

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
