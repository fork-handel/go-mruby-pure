import type {ReactNode} from 'react';
import {Portal} from '@rn-primitives/portal';
import GtkActionBar from '@plaatfm/ui/GtkActionBar';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import DetailsPane from '@/components/logged_in/shell/DetailsPane';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * components/AppTemplate.vue: the admin-settings shell — the main content, with
 * an optional details sidebar.
 *
 * Vue's app bar is gone: its breadcrumb repeated the nav entry you had just
 * clicked, and its `actions` slot held the create button, which is now
 * contributed to `app.runtime.primary-action` and drawn by the window. The
 * `<side-bar>` itself (with its `sideBarAvailablePanels`/`sideBarPanelContext`)
 * is left to the caller as a single `sideBar` ReactNode — each domain (Users,
 * Groups, Spaces) assembles its own panel set via files/SideBar.tsx (typed to that
 * domain's resource, not the file browser's `Resource`), the same way Vue's view
 * components (Users.vue, Groups.vue, ...) — not AppTemplate.vue — own
 * `sideBarAvailablePanels`.
 *
 * `#admin-settings-app-bar`'s sticky-on-scroll behavior (`useIsTopBarSticky`) and
 * `limitedScreenSpace` resize observer are a fixed top bar of a scrolling web page —
 * with no such page here, the app bar simply always sits at the top of the screen.
 */
export default function AppTemplate({
    showBatchActions = false,
    selectedCount = 0,
    onClearSelection,
    batchActions,
    children,
    sideBar,
}: {
    showBatchActions?: boolean;
    selectedCount?: number;
    onClearSelection?: () => void;
    /** The row of actions for the current selection (this app's BatchActions-shaped component). */
    batchActions?: ReactNode;
    /** The `mainContent` slot. */
    children: ReactNode;
    /** The assembled `<side-bar>` (see files/SideBar.tsx), or omitted when nothing is selected. */
    sideBar?: ReactNode;
}) {
    return (
        <DetailsPane open={!!sideBar} sidebar={sideBar}>
            <GtkBox className='flex-1'>
                <GtkBox className='flex-1'>{children}</GtkBox>

                {/* AppBar.tsx: "The selection's actions take the footer's place, not
            a row under the header." Administration is no different. */}
                {showBatchActions ? (
                    <Portal name='admin-batch-actions' hostName='footer'>
                        <GtkActionBar className='h-[54px] md:h-[47px]'>
                            <GtkBox className='w-full flex-row items-center justify-between gap-2 px-2'>
                                <GtkBox className='flex-row items-center gap-1'>{batchActions}</GtkBox>
                                {selectedCount > 0 ? (
                                    <GtkButton
                                        accessibilityRole='button'
                                        accessibilityLabel='Clear selection'
                                        onPress={onClearSelection}
                                        className='flex-row items-center gap-1 p-1'
                                    >
                                        <GtkLabel className=''>{selectedCount} selected</GtkLabel>
                                        <GtkImage name='x' size={14} className='' />
                                    </GtkButton>
                                ) : null}
                            </GtkBox>
                        </GtkActionBar>
                    </Portal>
                ) : null}
            </GtkBox>
        </DetailsPane>
    );
}
