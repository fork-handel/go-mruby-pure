import type {ReactNode, RefObject} from 'react';
import {Pressable, View} from 'react-native';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {actionRow} from '@/components/adw/gtk';

export type AdwActionRowProps = {
    title: ReactNode;
    subtitle?: ReactNode;
    titleLines?: number;
    subtitleLines?: number;
    useMarkup?: boolean;
    useUnderline?: boolean;
    titleSelectable?: boolean;
    subtitleSelectable?: boolean;
    iconName?: string;
    prefix?: ReactNode;
    prefixWidget?: ReactNode;
    suffix?: ReactNode;
    suffixWidget?: ReactNode;
    children?: ReactNode;
    trailingAction?: ReactNode;
    onPress?: () => void;
    onActivated?: () => void;
    activatable?: boolean;
    activatableWidget?: RefObject<any>;
    destructive?: boolean;
    disabled?: boolean;
    tooltipText?: string;
    className?: string;
    testID?: string;
    accessibilityLabel?: string;
};
export {actionRow};

export default function AdwActionRow({
    title,
    subtitle,
    titleLines = 0,
    subtitleLines = 0,
    iconName,
    prefix,
    prefixWidget,
    suffix,
    suffixWidget,
    children,
    trailingAction,
    onPress,
    onActivated,
    activatable,
    destructive,
    disabled,
    className,
    testID,
    accessibilityLabel,
}: AdwActionRowProps) {
    const press = onPress ?? onActivated;
    const isActivatable = !!press || !!activatable;
    const styles = actionRow({
        activatable: isActivatable && !disabled,
        destructive,
        hasTrailingAction: !!trailingAction,
        disabled,
    });
    const before = prefixWidget ?? prefix;
    const after = suffixWidget ?? suffix ?? children;
    const titleText = typeof title === 'string' ? title : title;
    const subtitleText = typeof subtitle === 'string' ? subtitle : subtitle;
    const content = (
        <>
            {iconName ? <GtkImage name={iconName as any} size={16} className={styles.icon()} /> : null}
            {before ? <GtkBox className={styles.prefix()}>{before}</GtkBox> : null}
            <GtkBox className={styles.body()}>
                <GtkLabel
                    numberOfLines={titleLines || 1}
                    className={styles.title()}
                    testID={testID ? `${testID}.label` : undefined}
                >
                    {titleText}
                </GtkLabel>
                {subtitleText ? (
                    <GtkLabel
                        numberOfLines={subtitleLines || 1}
                        className={styles.subtitle()}
                        testID={testID ? `${testID}.description` : undefined}
                    >
                        {subtitleText}
                    </GtkLabel>
                ) : null}
            </GtkBox>
            {after ? <GtkBox className={styles.suffix()}>{after}</GtkBox> : null}
        </>
    );
    if (press) {
        return (
            <View className={cn(styles.split(), className)}>
                <Pressable
                    accessibilityRole='button'
                    accessibilityLabel={accessibilityLabel}
                    onPress={disabled ? undefined : press}
                    disabled={disabled}
                    className={styles.splitMain()}
                    testID={testID}
                >
                    {content}
                </Pressable>
                {trailingAction ? <GtkBox className={styles.trailingAction()}>{trailingAction}</GtkBox> : null}
            </View>
        );
    }
    return (
        <View className={cn(styles.root(), className)} testID={testID} accessibilityLabel={accessibilityLabel}>
            {content}
            {trailingAction ? <GtkBox className={styles.suffix()}>{trailingAction}</GtkBox> : null}
        </View>
    );
}
