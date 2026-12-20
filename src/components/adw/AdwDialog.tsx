import type {ReactNode} from 'react';
import {useEffect} from 'react';
import {BackHandler, useWindowDimensions} from 'react-native';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {dialogSurface as dialog} from '@/components/adw/gtk';

export type AdwDialogProps = {
    title?: ReactNode;
    children: ReactNode;
    onClose: () => void;
    canClose?: boolean;
    contentWidth?: number;
    presentation?: 'auto' | 'floating' | 'bottom-sheet';
    className?: string;
};
export {dialog};
export const BOTTOM_SHEET_BREAKPOINT = 500;

export default function AdwDialog({
    title,
    children,
    onClose,
    canClose = true,
    contentWidth = 360,
    presentation = 'auto',
    className,
}: AdwDialogProps) {
    const {width} = useWindowDimensions();

    // Android hardware back closes the dialog (no-op on iOS/web). Web and
    // hardware-keyboard Escape arrive via onAccessibilityEscape below --
    // the cross-platform RN mechanism, no DOM APIs involved.
    useEffect(() => {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            if (!canClose) return false;
            onClose();
            return true;
        });
        return () => subscription.remove();
    }, [canClose, onClose]);
    const mode =
        presentation === 'auto' ? (width < BOTTOM_SHEET_BREAKPOINT ? 'bottom-sheet' : 'floating') : presentation;
    const styles = dialog({presentation: mode});
    return (
        <GtkButton
            variant='plain'
            testID='adw-dialog-dimming'
            accessibilityLabel='Close'
            className={styles.dimming()}
            onPress={() => canClose && onClose()}
            onAccessibilityEscape={() => canClose && onClose()}
        >
            <GtkButton
                variant='plain'
                testID='adw-dialog'
                accessibilityRole='none'
                onPress={(event) => event.stopPropagation()}
                style={mode === 'floating' ? {maxWidth: contentWidth} : undefined}
                className={cn(styles.sheet(), className)}
            >
                {title ? (
                    <GtkBox className={styles.header()}>
                        <GtkLabel numberOfLines={1} className={styles.title()}>
                            {title}
                        </GtkLabel>
                        {canClose ? (
                            <GtkButton
                                flat
                                accessibilityRole='button'
                                testID='Close'
                                accessibilityLabel='Close'
                                onPress={onClose}
                                className={styles.close()}
                            >
                                <GtkImage name='x' size={16} className={styles.closeIcon()} />
                            </GtkButton>
                        ) : null}
                    </GtkBox>
                ) : null}
                <GtkBox className={styles.content()}>{children}</GtkBox>
            </GtkButton>
        </GtkButton>
    );
}
