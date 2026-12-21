import {type PressableProps} from 'react-native';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';
import {sidebarItemDef as sidebarItem} from '@plaatfm/ui/gtk';

export type AdwSidebarItemProps = {
    icon: IconName;
    label: string;
    count?: number;
    selected?: boolean;
    className?: string;
} & PressableProps;
export {sidebarItem};

export default function AdwSidebarItem({
    icon,
    label,
    count,
    selected = false,
    onPress,
    className,
    ...rest
}: AdwSidebarItemProps) {
    const styles = sidebarItem({selected});
    return (
        <GtkButton
            accessibilityRole='button'
            accessibilityState={{selected}}
            onPress={onPress}
            data-selected={selected}
            {...rest}
            className={cn(styles.root(), className)}
        >
            <GtkImage name={icon} size={17} className={styles.icon()} />
            <GtkLabel numberOfLines={1} data-selected={selected} className={styles.label()}>
                {label}
            </GtkLabel>
            {count ? (
                <GtkBox>
                    <GtkLabel data-selected={selected} className={styles.count()}>
                        {count}
                    </GtkLabel>
                </GtkBox>
            ) : null}
        </GtkButton>
    );
}
