import type {ReactNode} from 'react';
import GtkImage from '@plaatfm/ui/GtkImage';
import Drop from '@plaatfm/ui/Drop';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

/**
 * Ported from web-pkg/src/components/ContextActions/ContextMenuQuickAction.vue:
 * the per-row "⋮" button that opens a resource's context menu. Web builds
 * this out of `<oc-button>` + `<oc-drop>`; this app already has that exact
 * pattern as `Drop` (src/components/topbar/Drop.tsx, used the same way by
 * EditDropdown.tsx), so this is a thin wrapper naming it for the files-list
 * quick-action use case and passing the resource through for the label.
 */
export default function ContextMenuQuickAction({
    item,
    title,
    children,
}: {
    item: Resource;
    /** Drop panel heading; defaults to a label naming the resource. */
    title?: string;
    /** ContextMenuQuickAction.vue's `#contextMenu` slot. */
    children: (close: () => void) => ReactNode;
}) {
    return (
        <Drop
            label={title ?? `Show context menu for ${item.name}`}
            toggle={<QuickActionIcon />}
            toggleTestID={`Show context menu for ${item.name}`}
        >
            {children}
        </Drop>
    );
}

function QuickActionIcon() {
    return <GtkImage name='ellipsis-vertical' size={15} className='' />;
}
