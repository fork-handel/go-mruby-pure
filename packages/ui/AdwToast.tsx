import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {toast} from '@plaatfm/ui/gtk';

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
