import type {ReactNode} from 'react';
import {PopoverPanel, type Anchor} from '@/components/Popover';
import {cn} from '@/lib/cn';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import {popoverMenu} from '@/components/adw/gtk';

export {popoverMenu};

export default function GtkPopoverMenu({
    anchor,
    onClose,
    width = 244,
    align = 'end',
    className,
    children,
}: {
    anchor: Anchor | null;
    onClose: () => void;
    width?: number;
    align?: 'start' | 'end';
    className?: string;
    children: ReactNode;
}) {
    const styles = popoverMenu();
    return (
        <PopoverPanel
            anchor={anchor}
            onClose={onClose}
            width={width}
            align={align}
            className={cn(styles.panel(), className)}
        >
            {children}
        </PopoverPanel>
    );
}

export function GtkPopoverSeparator() {
    const styles = popoverMenu();
    return <GtkBox className={styles.separator()} />;
}

export function GtkPopoverSectionLabel({label}: {label: string}) {
    const styles = popoverMenu();
    return <GtkLabel className={styles.sectionLabel()}>{label}</GtkLabel>;
}
