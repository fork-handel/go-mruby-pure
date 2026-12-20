import type {ReactNode} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import {cn} from '@/lib/cn';
import {overlaySplitView} from '@/components/adw/gtk';

/**
 * AdwOverlaySplitView - sidebar/content split view with collapsed overlay mode.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 */
export type AdwOverlaySplitViewProps = {
    sidebar: ReactNode;
    children: ReactNode;
    collapsed?: boolean;
    /** Leave unset to let `collapsed` and `pinSidebar` decide. */
    showSidebar?: boolean;
    pinSidebar?: boolean;
    sidebarPosition?: 'start' | 'end';
    /** The hide gesture's stand-in: pressing the dimmed content. */
    onHide?: () => void;
    sidebarWidth?: string | number;
    className?: string;
};

export {overlaySplitView};
export default function AdwOverlaySplitView({
    sidebar,
    children,
    collapsed = false,
    showSidebar,
    pinSidebar = false,
    sidebarPosition = 'start',
    onHide,
    sidebarWidth = 'w-sidebar',
    className,
}: AdwOverlaySplitViewProps) {
    const visible = showSidebar ?? (pinSidebar || !collapsed);
    const widthClass = typeof sidebarWidth === 'string' ? sidebarWidth : undefined;
    const widthStyle = typeof sidebarWidth === 'number' ? {width: sidebarWidth} : undefined;
    const atEnd = sidebarPosition === 'end';
    const styles = overlaySplitView({collapsed, atEnd});

    if (collapsed) {
        return (
            <GtkBox className={cn(styles.root(), className)}>
                <GtkBox className={styles.collapsedContent()}>{children}</GtkBox>
                {visible ? (
                    <>
                        <GtkButton accessibilityLabel='Hide sidebar' onPress={onHide} className={styles.backdrop()} />
                        <GtkBox className={cn(styles.overlaySidebar(), widthClass)} style={widthStyle}>
                            {sidebar}
                        </GtkBox>
                    </>
                ) : null}
            </GtkBox>
        );
    }

    return (
        <GtkBox className={cn(styles.root(), className)}>
            {visible ? (
                <GtkBox className={cn(styles.inlineSidebar(), widthClass)} style={widthStyle}>
                    {sidebar}
                </GtkBox>
            ) : null}
            <GtkBox className={styles.content()}>{children}</GtkBox>
        </GtkBox>
    );
}
