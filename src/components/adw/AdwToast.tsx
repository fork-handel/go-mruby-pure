import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {toast} from '@/components/adw/gtk';

export {toast as adwToast};

export default function AdwToast({
    title,
    description,
    onClose,
}: {
    title: string;
    description?: string;
    onClose?: () => void;
}) {
    const styles = toast();
    return (
        <GtkBox className={styles.root()}>
            <GtkBox className={styles.body()}>
                <GtkLabel testID={title} className={styles.title()}>
                    {title}
                </GtkLabel>
                {description ? <GtkLabel className={styles.description()}>{description}</GtkLabel> : null}
            </GtkBox>
            {onClose ? (
                <GtkButton
                    variant='plain'
                    accessibilityRole='button'
                    accessibilityLabel='Close'
                    hitSlop={8}
                    onPress={onClose}
                    className={styles.close()}
                >
                    <GtkImage name='x' size={16} className={styles.closeIcon()} />
                </GtkButton>
            ) : null}
        </GtkBox>
    );
}
