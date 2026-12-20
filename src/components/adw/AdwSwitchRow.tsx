import type {ReactNode} from 'react';
import {Pressable} from 'react-native';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkSwitch from '@/components/adw/GtkSwitch';
import {cn} from '@/lib/cn';
import {switchRow} from '@/components/adw/gtk';

export type AdwSwitchRowProps = {
    title: string;
    subtitle?: string;
    titleLines?: number;
    subtitleLines?: number;
    prefix?: ReactNode;
    prefixWidget?: ReactNode;
    suffix?: ReactNode;
    suffixWidget?: ReactNode;
    value?: boolean;
    active?: boolean;
    onValueChange?: (next: boolean) => void;
    onActiveChanged?: (next: boolean) => void;
    onActivated?: () => void;
    disabled?: boolean;
    className?: string;
};
export {switchRow};

export default function AdwSwitchRow({
    title,
    subtitle,
    titleLines = 0,
    subtitleLines = 0,
    prefix,
    prefixWidget,
    suffix,
    suffixWidget,
    value,
    active,
    onValueChange,
    onActiveChanged,
    onActivated,
    disabled,
    className,
}: AdwSwitchRowProps) {
    const checked = active ?? value ?? false;
    const onChange = onActiveChanged ?? onValueChange;
    const styles = switchRow({activatable: !disabled, disabled});
    const before = prefixWidget ?? prefix;
    const after = suffixWidget ?? suffix;
    return (
        <Pressable
            accessibilityRole='switch'
            accessibilityState={{checked, disabled}}
            disabled={disabled}
            onPress={
                disabled
                    ? undefined
                    : () => {
                          onChange?.(!checked);
                          onActivated?.();
                      }
            }
            className={cn(styles.root(), className)}
        >
            {before ? <GtkBox className={styles.prefix()}>{before}</GtkBox> : null}
            <GtkBox className={styles.body()}>
                <GtkLabel numberOfLines={titleLines || 1} className={styles.title()}>
                    {title}
                </GtkLabel>
                {subtitle ? (
                    <GtkLabel numberOfLines={subtitleLines || 1} className={styles.subtitle()}>
                        {subtitle}
                    </GtkLabel>
                ) : null}
            </GtkBox>
            <GtkBox className={styles.suffix()}>
                <GtkSwitch value={checked} onValueChange={onChange} disabled={disabled} accessibilityLabel={title} />
                {after}
            </GtkBox>
        </Pressable>
    );
}
