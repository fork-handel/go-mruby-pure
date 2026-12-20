import type {ReactNode} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import {cn} from '@/lib/cn';
import {applicationWindow} from '@/components/adw/gtk';

/**
 * AdwApplicationWindow - top-level window container.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 */
export type AdwApplicationWindowProps = {
    children: ReactNode;
    className?: string;
};

export {applicationWindow};
export default function AdwApplicationWindow({children, className}: AdwApplicationWindowProps) {
    const styles = applicationWindow();
    return (
        <GtkBox className={cn(styles.root(), className)}>
            <GtkBox className={styles.content()}>{children}</GtkBox>
        </GtkBox>
    );
}
