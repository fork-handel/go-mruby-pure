import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import GtkRadio from '@plaatfm/ui/GtkRadio';
import {button} from '@plaatfm/ui/gtk';
import {cn} from '@plaatfm/ui/cn';
import {modelButton} from '@plaatfm/ui/gtk';

export {modelButton};

export default function GtkModelButton({
    label,
    icon,
    destructive = false,
    checked = false,
    radio = false,
    submenu = false,
    badge,
    disabled = false,
    onPress,
    className,
    testID,
}: {
    label: string;
    icon?: IconName;
    destructive?: boolean;
    checked?: boolean;
    radio?: boolean;
    submenu?: boolean;
    badge?: number;
    disabled?: boolean;
    onPress?: () => void;
    className?: string;
    testID?: string;
}) {
    const styles = modelButton({destructive});
    return (
        <GtkButton
            variant='plain'
            accessibilityLabel={label}
            accessibilityRole={radio ? 'menuitemradio' : 'menuitem'}
            accessibilityState={radio || checked ? {checked} : undefined}
            disabled={disabled}
            onPress={onPress}
            className={cn(styles.root(), className)}
            testID={testID}
        >
            {radio || checked ? (
                <GtkBox className={styles.check()}>
                    {radio ? <GtkRadio checked={checked} /> : checked ? <GtkImage name='check' size={14} /> : null}
                </GtkBox>
            ) : icon ? (
                <GtkImage name={icon} size={16} className={styles.icon()} />
            ) : null}
            <GtkLabel numberOfLines={1} className={styles.label()}>
                {label}
            </GtkLabel>
            {submenu ? <GtkImage name='chevron-right' size={13} className={styles.submenu()} /> : null}
            {badge ? (
                <GtkBox className={styles.badge()}>
                    <GtkLabel className={styles.badgeLabel()}>{badge}</GtkLabel>
                </GtkBox>
            ) : null}
        </GtkButton>
    );
}
