import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import GtkBox from '@/components/adw/GtkBox';
import {progressBar} from '@/components/adw/gtk';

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
