import type {ReactNode} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage, {type IconName} from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {statusPage} from '@/components/adw/gtk';

/**
 * AdwStatusPage - placeholder page for empty/error/loading states.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 */
export type AdwStatusPageProps = {
    icon?: IconName;
    /** Usually a string; a ReactNode for a caller that marks part of it up. */
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    /** The variant Adwaita uses inside a pane rather than on a whole window. */
    compact?: boolean;
    className?: string;
    testID?: string;
    titleTestID?: string;
    descriptionTestID?: string;
};

export {statusPage};

export default function AdwStatusPage({
    icon,
    title,
    description,
    children,
    compact = false,
    className,
    testID = 'adw-status-page',
    titleTestID = `${testID}.title`,
    descriptionTestID = `${testID}.description`,
}: AdwStatusPageProps) {
    const styles = statusPage({compact});

    return (
        <GtkBox testID={testID} className={cn(styles.root(), className)}>
            <GtkBox className={styles.clamp()}>
                {icon ? <GtkImage name={icon} size={compact ? 96 : 128} className={styles.icon()} /> : null}

                <GtkBox className={styles.labels()}>
                    <GtkLabel className={styles.title()} testID={titleTestID}>
                        {title}
                    </GtkLabel>
                    {description ? (
                        <GtkLabel className={styles.description()} testID={descriptionTestID}>
                            {description}
                        </GtkLabel>
                    ) : null}
                </GtkBox>

                {children}
            </GtkBox>
        </GtkBox>
    );
}
