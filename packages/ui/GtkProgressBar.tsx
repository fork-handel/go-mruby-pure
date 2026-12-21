import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';
import GtkBox from '@plaatfm/ui/GtkBox';
import {progressBar} from '@plaatfm/ui/gtk';

export {progressBar};

export default function GtkProgressBar({
    fraction,
    label,
    className,
}: {
    fraction: number;
    label?: string;
    className?: string;
}) {
    const pct = Math.max(0, Math.min(1, fraction));
    const over = pct > 0.9;
    const styles = progressBar({over});

    return (
        <GtkBox className={cn(styles.root(), className)}>
            <GtkBox
                accessibilityRole='progressbar'
                accessibilityValue={{now: Math.round(pct * 100), min: 0, max: 100}}
                className={styles.track()}
            >
                <GtkBox style={{width: `${pct * 100}%`}} className={styles.fill()} />
            </GtkBox>
            {label ? <GtkLabel className={styles.label()}>{label}</GtkLabel> : null}
        </GtkBox>
    );
}
