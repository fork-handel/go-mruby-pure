import type {ReactNode} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import {cn} from '@/lib/cn';
import {toolbarView} from '@/components/adw/gtk';

/**
 * AdwToolbarView - top/bottom bars around main content.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 */
export type AdwToolbarViewProps = {
    topBar?: ReactNode;
    bottomBar?: ReactNode;
    children: ReactNode;
    className?: string;
};

export {toolbarView};
export default function AdwToolbarView({topBar, bottomBar, children, className}: AdwToolbarViewProps) {
    const styles = toolbarView();
    return (
        <GtkBox className={cn(styles.root(), className)}>
            {topBar ? <GtkBox className={styles.topBar()}>{topBar}</GtkBox> : null}
            <GtkBox className={styles.content()}>{children}</GtkBox>
            {bottomBar ? <GtkBox className={styles.bottomBar()}>{bottomBar}</GtkBox> : null}
        </GtkBox>
    );
}
