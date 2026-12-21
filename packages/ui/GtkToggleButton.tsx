import {type PressableProps} from 'react-native';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import {button} from '@plaatfm/ui/gtk';
import {cn} from '@plaatfm/ui/cn';
import {toggleButton} from '@plaatfm/ui/gtk';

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
