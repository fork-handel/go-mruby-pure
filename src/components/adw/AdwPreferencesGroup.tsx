import type {ReactNode} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {preferencesGroup} from '@/components/adw/gtk';

/**
 * AdwPreferencesGroup - titled boxed list group.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json):
 * CSS node: preferencesgroup > box
 *   ├── box.header[.single-line]
 *   │   └── box.labels > label#title + label#description
 *   └── box
 *       ├── listbox.boxed-list
 *       └── …
 */
export type AdwPreferencesGroupProps = {
    title?: string;
    description?: string;
    /** Preferred name in local codebase. */
    suffix?: ReactNode;
    /** Adwaita name alias. */
    headerSuffix?: ReactNode;
    separateRows?: boolean;
    children: ReactNode;
    className?: string;
};

export {preferencesGroup};

export default function AdwPreferencesGroup({
    title,
    description,
    suffix,
    headerSuffix,
    separateRows = false,
    children,
    className,
}: AdwPreferencesGroupProps) {
    const styles = preferencesGroup({separateRows});
    const headerEnd = suffix ?? headerSuffix;

    return (
        <GtkBox className={cn(styles.root(), className)}>
            {title || headerEnd ? (
                <GtkBox className={styles.header()}>
                    <GtkBox className={styles.labels()}>
                        {title ? <GtkLabel className={styles.title()}>{title}</GtkLabel> : null}
                    </GtkBox>
                    {headerEnd}
                </GtkBox>
            ) : null}

            {description ? <GtkLabel className={styles.description()}>{description}</GtkLabel> : null}

            <GtkBox className={styles.list()}>{children}</GtkBox>
        </GtkBox>
    );
}
