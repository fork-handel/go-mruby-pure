import type {ReactNode} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import {popoverMenu} from '@/components/adw/gtk';

export default function GtkPopoverMenuSection({label, children}: {label?: string; children: ReactNode}) {
    const styles = popoverMenu();
    return (
        <GtkBox className={styles.section()}>
            {label ? <GtkLabel className={styles.sectionLabel()}>{label}</GtkLabel> : null}
            {children}
        </GtkBox>
    );
}
