import type {ReactNode} from 'react';
import {cn} from '@/lib/cn';
import GtkBox from '@/components/adw/GtkBox';
import {overlaySplitViewGtk as overlaySplitView} from '@/components/adw/gtk';

export {overlaySplitView};
/**
 * The GTK shell *is* the split view (AdwOverlaySplitView in app.rb), so the
 * page draws neither pane: the sidebar is still rendered, because that is what
 * mounts SidebarNav.gtk.tsx and its header to publish the pane's contents over
 * the bridge, and those render nothing.
 */
export default function AdwOverlaySplitView({
    sidebar,
    children,
    className,
}: {
    sidebar: ReactNode;
    children: ReactNode;
    collapsed?: boolean;
    showSidebar?: boolean;
    pinSidebar?: boolean;
    sidebarPosition?: 'start' | 'end';
    onHide?: () => void;
    className?: string;
}) {
    const styles = overlaySplitView();
    return (
        <GtkBox className={cn(styles.root(), className)}>
            {/* Mounted, not laid out: the bridges publish from their effects, which
          run under `display: none` just the same, and the pane itself is the
          shell's. Anything with a box here takes space from the content, so
          the display is set inline rather than through a class -- nothing
          about this depends on the stylesheet resolving. */}
            <GtkBox style={{display: 'none'}}>{sidebar}</GtkBox>
            {children}
        </GtkBox>
    );
}
