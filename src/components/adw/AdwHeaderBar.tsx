import type {ReactNode} from 'react';
import {type ViewProps} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {useNavigation} from '@/hooks/navigation';
import {viewerClose} from '@/store/route_store';
import {headerBar} from '@/components/adw/gtk';

/**
 * AdwHeaderBar - pane header bar.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 * Preserves local behavior: safe area, back button, selection mode.
 */
export type AdwHeaderBarProps = {
    showBackButton?: boolean;
    start?: ReactNode;
    title?: ReactNode;
    end?: ReactNode;
    selectionMode?: boolean;
    className?: string;
} & ViewProps;

export {headerBar};

export default function AdwHeaderBar({
    showBackButton = true,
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
                    {showBackButton ? <BackButton /> : null}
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

function BackButton() {
    const {viewing} = useNavigation();
    if (!viewing) return null;
    const styles = headerBar();

    return (
        <GtkButton
            variant='plain'
            accessibilityRole='button'
            accessibilityLabel='Back'
            testID='Back'
            onPress={() => viewerClose.run?.()}
            className={styles.backButton()}
        >
            <GtkImage name='chevron-left' size={18} className={styles.backIcon()} />
        </GtkButton>
    );
}
