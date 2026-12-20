import type {ReactNode} from 'react';
import {Pressable, View} from 'react-native';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {buttonRow} from '@/components/adw/gtk';

export type AdwButtonRowProps = {
    title: string;
    onPress?: () => void;
    onActivated?: () => void;
    startIcon?: ReactNode;
    endIcon?: ReactNode;
    startIconName?: string;
    endIconName?: string;
    suggested?: boolean;
    destructive?: boolean;
    disabled?: boolean;
    className?: string;
    testID?: string;
};

export {buttonRow};

export default function AdwButtonRow({
    title,
    onPress,
    onActivated,
    startIcon,
    endIcon,
    startIconName,
    endIconName,
    suggested,
    destructive,
    disabled,
    className,
    testID,
}: AdwButtonRowProps) {
    const styles = buttonRow({suggested, destructive, disabled});
    const press = onPress ?? onActivated;
    return (
        <Pressable
            accessibilityRole='button'
            onPress={disabled ? undefined : press}
            disabled={disabled}
            className={cn(styles.root(), className)}
            testID={testID}
        >
            {startIconName ? (
                <GtkImage name={startIconName as any} size={16} className={styles.icon()} />
            ) : startIcon ? (
                <View className={styles.icon()}>{startIcon}</View>
            ) : null}
            <GtkLabel className={styles.title()} testID={testID ? `${testID}-label` : undefined}>
                {title}
            </GtkLabel>
            {endIconName ? (
                <GtkImage name={endIconName as any} size={16} className={styles.icon()} />
            ) : endIcon ? (
                <View className={styles.icon()}>{endIcon}</View>
            ) : null}
        </Pressable>
    );
}
