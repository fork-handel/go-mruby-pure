import type {ReactNode} from 'react';
import {type ViewProps} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';

import {headerBar} from '@plaatfm/ui/gtk';

/**
 * AdwHeaderBar - pane header bar.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 * Preserves local behavior: safe area, back button, selection mode.
 */
export type AdwHeaderBarProps = {
    showBackButton?: boolean;
    /** Show the viewer's close (back) button; the shell decides from route state. */
    showCloseButton?: boolean;
    /** Pressed when the close button is tapped; the shell wires its viewer-close there. */
    onClose?: () => void;
    start?: ReactNode;
    title?: ReactNode;
    end?: ReactNode;
    selectionMode?: boolean;
    className?: string;
} & ViewProps;

export {headerBar};

export default function AdwHeaderBar({
    showBackButton = true,
    showCloseButton = false,
    onClose,
    start,
    title,
    end,
    selectionMode = false,
    className,
    ...rest
}: AdwHeaderBarProps) {
    const insets = useSafeAreaInsets();
    const styles = headerBar({selectionMode});

    return (
        <GtkBox className={cn(styles.root(), className)} style={{paddingTop: insets.top}} {...rest}>
            <GtkBox className={styles.row()}>
                <GtkBox className={styles.start()}>
                    {showBackButton && showCloseButton ? <BackButton onPress={onClose} /> : null}
                    {start}
                </GtkBox>
                <GtkBox className={styles.title()}>
                    {typeof title === 'string' || typeof title === 'number' ? (
                        title !== '' ? (
                            <GtkLabel numberOfLines={1} className={styles.titleLabel()}>
                                {title}
                            </GtkLabel>
                        ) : null
                    ) : (
                        title
                    )}
                </GtkBox>
                <GtkBox className={styles.end()}>{end}</GtkBox>
            </GtkBox>
        </GtkBox>
    );
}

function BackButton({onPress}: {onPress?: () => void}) {
    const styles = headerBar();

    return (
        <GtkButton
            variant='plain'
            accessibilityRole='button'
            accessibilityLabel='Back'
            testID='Back'
            onPress={onPress}
            className={styles.backButton()}
        >
            <GtkImage name='chevron-left' size={18} className={styles.backIcon()} />
        </GtkButton>
    );
}
