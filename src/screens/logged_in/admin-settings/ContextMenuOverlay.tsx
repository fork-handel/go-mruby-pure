import type {ReactNode} from 'react';
import {useWindowDimensions} from 'react-native';
import {PopoverPanel} from '@plaatfm/ui/Popover';
import GtkBox from '@plaatfm/ui/GtkBox';

/**
 * The admin-settings `<oc-drop>` equivalent for a row's "…" context menu
 * (Users/ContextActions.vue, Groups/ContextActions.vue, Spaces/ContextActions.vue
 * are each opened this way from their list's `#contextMenu` slot). Unlike
 * files/ContextMenuQuickAction.tsx (typed to a webdav `Resource` and rendered
 * inline per row), admin rows call back to the page to say "show the menu for
 * this item" (UsersList's `onOpenContextActions`, GroupsList's `onOpenActions`,
 * SpacesList's `renderActions`), so the page owns one overlay instance instead
 * of each row owning a `Drop`.
 *
 * Menus are popovers, not dialogs: rendered through the shared `PopoverPanel`
 * portal host, anchored to the top-right where the page-level menu opens.
 */
export default function ContextMenuOverlay({
    visible,
    onClose,
    children,
}: {
    visible: boolean;
    onClose: () => void;
    children: ReactNode;
}) {
    const {width} = useWindowDimensions();
    const anchor = visible ? {x: width - 256, y: 52, width: 244, height: 0} : null;

    return (
        <PopoverPanel anchor={anchor} onClose={onClose} width={244} align='end'>
            <GtkBox className='p-1.5'>{children}</GtkBox>
        </PopoverPanel>
    );
}
