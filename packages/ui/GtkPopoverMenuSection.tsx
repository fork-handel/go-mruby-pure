import type {ReactNode} from 'react';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {popoverMenu} from '@plaatfm/ui/gtk';

export default function GtkPopoverMenuSection({label, children}: {label?: string; children: ReactNode}) {
    const styles = popoverMenu();
    return (
        <GtkBox className={styles.section()}>
            {label ? <GtkLabel className={styles.sectionLabel()}>{label}</GtkLabel> : null}
            {children}
        </GtkBox>
    );
}
