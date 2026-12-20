import {useState, type ReactNode} from 'react';
import {Pressable, View} from 'react-native';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkSwitch from '@/components/adw/GtkSwitch';
import {cn} from '@/lib/cn';
import {expanderRow} from '@/components/adw/gtk';

export type AdwExpanderRowProps = {
    title: string;
    subtitle?: string;
    titleLines?: number;
    subtitleLines?: number;
    expanded?: boolean;
    showEnableSwitch?: boolean;
    enableExpansion?: boolean;
    prefix?: ReactNode;
    prefixWidget?: ReactNode;
    suffix?: ReactNode;
    suffixWidget?: ReactNode;
    disabled?: boolean;
    children?: ReactNode;
    onExpandedChanged?: (expanded: boolean) => void;
    onEnableExpansionChanged?: (enabled: boolean) => void;
    className?: string;
};
export {expanderRow};

export default function AdwExpanderRow({
    title,
    subtitle,
    titleLines = 0,
    subtitleLines = 0,
    expanded: controlledExpanded,
    showEnableSwitch = false,
    enableExpansion: controlledEnable,
    prefix,
    prefixWidget,
    suffix,
    suffixWidget,
    disabled,
    children,
    onExpandedChanged,
    onEnableExpansionChanged,
    className,
}: AdwExpanderRowProps) {
    const [internalExpanded, setInternalExpanded] = useState(false);
    const [internalEnable, setInternalEnable] = useState(true);
    const requested = controlledExpanded ?? internalExpanded;
    const enableExpansion = controlledEnable ?? internalEnable;
    const expanded = requested && enableExpansion;
    const styles = expanderRow({disabled});
    const before = prefixWidget ?? prefix;
    const after = suffixWidget ?? suffix;
    const setExpanded = (next: boolean) => {
        if (controlledExpanded === undefined) setInternalExpanded(next);
        onExpandedChanged?.(next);
    };
    const setEnable = (next: boolean) => {
        if (controlledEnable === undefined) setInternalEnable(next);
        onEnableExpansionChanged?.(next);
        setExpanded(next);
    };
    return (
        <View className={cn(styles.root(), className)}>
            <Pressable
                accessibilityRole='button'
                accessibilityState={{expanded, disabled}}
                disabled={disabled}
                onPress={disabled || !enableExpansion ? undefined : () => setExpanded(!expanded)}
                className={styles.header()}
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
                    {after}
                    {showEnableSwitch ? (
                        <GtkSwitch
                            value={enableExpansion}
                            onValueChange={setEnable}
                            disabled={disabled}
                            accessibilityLabel={title}
                        />
                    ) : null}
                    <GtkImage name={expanded ? 'chevron-up' : 'chevron-down'} size={16} className={styles.arrow()} />
                </GtkBox>
            </Pressable>
            {expanded ? <View className={styles.nested()}>{children}</View> : null}
        </View>
    );
}
