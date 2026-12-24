import {
    APP_HEADER_END,
    APP_RUNTIME_DETAILS,
    APP_HEADER_LOCATION,
    APP_HEADER_START,
    APP_RUNTIME_HEADER_CENTER,
    APP_RUNTIME_HEADER_RIGHT,
    APP_RUNTIME_PRIMARY_ACTION,
} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import AdwHeaderBar from '@plaatfm/ui/AdwHeaderBar';
import AdwWindowTitle from '@plaatfm/ui/AdwWindowTitle';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkSearchBar from '@plaatfm/ui/GtkSearchBar';
import GtkToggleButton from '@plaatfm/ui/GtkToggleButton';
import CustomComponentTarget from '@/extensions/CustomComponentTarget';
import {closeSearch, setSearchTerm, submitSearch} from '@/components/shell/topbar/GlobalSearchBar';
import {useSearchBar} from '@/hooks/search_bar';
import {clearSelection, selectAll} from '@plaatfm/core/store/selection_store';
import {useActiveSelection} from '@/hooks/selection';
import {toggleSideBar} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {useNavigation} from '@/hooks/navigation';
import {viewerClose} from '@plaatfm/core/store/route_store';
import {cn} from '@plaatfm/ui/cn';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * The content pane's header bar: the primary action at the start, the location
 * in the middle, the view's own controls at the end. The main menu is not here
 * -- it belongs to the sidebar pane, as nautilus-window.blp has it.
 *
 * `showSidebarButton` is Nautilus's `toolbar.show-sidebar-button`, set at the
 * breakpoint that collapses the split view: with the sidebar pane off screen
 * this toggle is the only way to reach it, so it is how the sidebar opens on a
 * narrow window. Its state is the split view's `show-sidebar`, which is why it
 * is passed in rather than held here.
 *
 * Search replaces the title rather than revealing a second bar, which is what
 * nautilus-toolbar.blp does: it crossfades between the path bar and the search
 * container.
 */
import {logDebug} from '@plaatfm/core/utils/log';

export default function ContentHeaderBar({
    appId,
    showSidebar,
    showSidebarButton = false,
    onToggleSidebar,
}: {
    appId: string;
    showSidebar?: boolean;
    showSidebarButton?: boolean;
    onToggleSidebar?: () => void;
}) {
    const {viewing} = useNavigation();
    const {active: searching, term} = useSearchBar();
    const {owner: selectionOwner, resources: selected, available} = useActiveSelection();
    const selecting = selected.length > 0;
    logDebug('ContentHeaderBar: rendering', {viewing, searching, selecting, showSidebarButton});

    // `app.runtime.details` is empty until a screen registers a pane.
    const {customComponent: detailPanes} = useExtensionPoint(APP_RUNTIME_DETAILS);
    const hasDetails = detailPanes.length > 0;
    const {open: detailsOpen, forceOpen} = useSideBar();

    return (
        <>
            <AdwHeaderBar
                accessibilityRole='header'
                accessibilityLabel='Content'
                showCloseButton={viewing}
                onClose={() => viewerClose.run?.()}
                selectionMode={selecting}
                start={
                    selecting ? (
                        <GtkButton
                            accessibilityRole='button'
                            onPress={() => clearSelection(selectionOwner)}
                            className={cn('h-[34px] flex-row items-center justify-center gap-2', 'px-3', '')}
                        >
                            <GtkLabel className={cn('')}>Cancel</GtkLabel>
                        </GtkButton>
                    ) : searching ? null : (
                        <>
                            {showSidebarButton ? (
                                <GtkToggleButton
                                    icon='panel-left'
                                    checked={!!showSidebar}
                                    accessibilityLabel='Show sidebar'
                                    onPress={onToggleSidebar}
                                />
                            ) : null}
                            <CustomComponentTarget extensionPoint={APP_HEADER_START} />
                            <CustomComponentTarget extensionPoint={APP_RUNTIME_PRIMARY_ACTION} />
                        </>
                    )
                }
                title={
                    selecting ? (
                        <AdwWindowTitle
                            title={`${selected.length} selected`}
                            subtitle={`of ${available.length} items`}
                        />
                    ) : searching ? (
                        <GtkSearchBar
                            testID='Search'
                            value={term}
                            onChangeText={setSearchTerm}
                            onSubmitEditing={submitSearch}
                            onBlur={closeSearch}
                            returnKeyType='search'
                            autoFocus
                            placeholder='Search everywhere'
                            className='w-full p-0'
                        />
                    ) : (
                        <>
                            <CustomComponentTarget extensionPoint={APP_HEADER_LOCATION} />
                            <CustomComponentTarget extensionPoint={APP_RUNTIME_HEADER_CENTER} />
                        </>
                    )
                }
                end={
                    selecting ? (
                        <GtkButton
                            accessibilityRole='button'
                            onPress={
                                selected.length === available.length
                                    ? () => clearSelection(selectionOwner)
                                    : () => selectAll(selectionOwner)
                            }
                            className={cn('h-[34px] flex-row items-center justify-center gap-2', 'px-3', '')}
                        >
                            <GtkLabel className={cn('')}>
                                {selected.length === available.length ? 'Deselect All' : 'Select All'}
                            </GtkLabel>
                        </GtkButton>
                    ) : (
                        <>
                            <CustomComponentTarget extensionPoint={APP_HEADER_END} />
                            <CustomComponentTarget extensionPoint={APP_RUNTIME_HEADER_RIGHT} />
                            {hasDetails ? (
                                <GtkToggleButton
                                    icon='panel-right'
                                    checked={forceOpen ?? detailsOpen}
                                    accessibilityLabel={detailsOpen ? 'Hide details' : 'Show details'}
                                    onPress={toggleSideBar}
                                />
                            ) : null}
                        </>
                    )
                }
            />
        </>
    );
}
