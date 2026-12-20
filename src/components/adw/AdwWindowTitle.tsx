import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {windowTitle} from '@/components/adw/gtk';

/**
 * AdwWindowTitle - title/subtitle for a header bar.
 */
export type AdwWindowTitleProps = {
    title: string;
    subtitle?: string;
    className?: string;
    titleTestID?: string;
};

export {windowTitle};

export default function AdwWindowTitle({title, subtitle, className, titleTestID}: AdwWindowTitleProps) {
    const styles = windowTitle();
    return (
        <GtkBox className={cn(styles.root(), className)}>
            <GtkLabel numberOfLines={1} className={styles.title()} testID={titleTestID}>
                {title}
            </GtkLabel>
            {subtitle ? (
                <GtkLabel numberOfLines={1} className={styles.subtitle()}>
                    {subtitle}
                </GtkLabel>
            ) : null}
        </GtkBox>
    );
}
