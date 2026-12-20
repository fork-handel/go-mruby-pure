import type {ReactNode} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import GtkScrolledWindow from '@/components/adw/GtkScrolledWindow';
import {cn} from '@/lib/cn';
import {sidebar} from '@/components/adw/gtk';

export type AdwSidebarProps = {header?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string};
export {sidebar};

export default function AdwSidebar({header, footer, children, className}: AdwSidebarProps) {
    const styles = sidebar();
    return (
        <GtkBox className={cn(styles.root(), className)}>
            {header}
            <GtkScrolledWindow className={styles.scroller()} contentContainerClassName={styles.content()}>
                {children}
            </GtkScrolledWindow>
            {footer ? <GtkBox className={styles.footer()}>{footer}</GtkBox> : null}
        </GtkBox>
    );
}
