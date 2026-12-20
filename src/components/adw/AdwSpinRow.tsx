import {useState, type ReactNode} from 'react';
import {Pressable, View} from 'react-native';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {spinRow} from '@/components/adw/gtk';

export type AdwSpinRowProps = {
    title: string;
    subtitle?: string;
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    digits?: number;
    onValueChanged?: (value: number) => void;
    onChange?: (value: number) => void;
    prefix?: ReactNode;
    prefixWidget?: ReactNode;
    suffix?: ReactNode;
    suffixWidget?: ReactNode;
    disabled?: boolean;
    className?: string;
};
export {spinRow};

export default function AdwSpinRow({
    title,
    subtitle,
    value: controlled,
    min = 0,
    max = 100,
    step = 1,
    digits = 0,
    onValueChanged,
    onChange,
    prefix,
    prefixWidget,
    suffix,
    suffixWidget,
    disabled,
    className,
}: AdwSpinRowProps) {
    const [internal, setInternal] = useState(min);
    const value = controlled ?? internal;
    const setValue = (next: number) => {
        const clamped = Math.min(max, Math.max(min, next));
        if (controlled === undefined) setInternal(clamped);
        onValueChanged?.(clamped);
        onChange?.(clamped);
    };
    const styles = spinRow({disabled});
    const before = prefixWidget ?? prefix;
    const after = suffixWidget ?? suffix;
    const fmt = value.toFixed(digits);
    return (
        <View className={cn(styles.root(), className)}>
            {before ? <GtkBox className={styles.prefix()}>{before}</GtkBox> : null}
            <GtkBox className={styles.body()}>
                <GtkLabel numberOfLines={1} className={styles.title()}>
                    {title}
                </GtkLabel>
                {subtitle ? (
                    <GtkLabel numberOfLines={1} className={styles.subtitle()}>
                        {subtitle}
                    </GtkLabel>
                ) : null}
            </GtkBox>
            <View className={styles.controls()}>
                <Pressable
                    accessibilityRole='button'
                    accessibilityLabel='Decrease'
                    disabled={disabled || value <= min}
                    onPress={() => setValue(value - step)}
                    className={styles.btn()}
                >
                    <GtkImage name='minus' size={16} className={styles.icon()} />
                </Pressable>
                <GtkLabel className={styles.value()}>{fmt}</GtkLabel>
                <Pressable
                    accessibilityRole='button'
                    accessibilityLabel='Increase'
                    disabled={disabled || value >= max}
                    onPress={() => setValue(value + step)}
                    className={styles.btn()}
                >
                    <GtkImage name='plus' size={16} className={styles.icon()} />
                </Pressable>
                {after}
            </View>
        </View>
    );
}
