import {APP_FILES_FOLDER_VIEWS_FOLDER} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useEffect, useState} from 'react';
import {useIsFocused} from 'expo-router';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {usePrefs} from '@/hooks/prefs';
import {
    publishAvailable,
    pruneSelection,
    replaceSelection,
    setActiveOwner,
    toggleSelection,
} from '@plaatfm/core/store/selection_store';
import {useSelection} from '@/hooks/selection';
import ListInfo from '@/screens/logged_in/files/ListInfo';
import QuickActions from '@/screens/logged_in/files/QuickActions';
import type {PointIdOf} from '@plaatfm/extension-system/extension-points';
import GtkBox from '@plaatfm/ui/GtkBox';

import {debug} from '@plaatfm/ui/debug';
import {logDebug} from '@plaatfm/core/utils/log';

const log = debug('plaat:render');

/**
 * The folder view host: renders the view registered at `viewPoint` for
 * `prefs.viewMode` and owns the selection, which the table header, the tiles
 * and the action sheet share.
 */
export default function ResourceList({
    resources,
    loading,
    refreshing,
    onRefresh,
    onOpen,
    onAct,
    onSelectionChange,
    quickActionsContext,
    QuickActionsComponent,
    viewPoint = APP_FILES_FOLDER_VIEWS_FOLDER,
    testIDPrefix,
    owner,
    activateOnSingleTap = false,
}: {
    resources: Resource[];
    loading?: boolean;
    refreshing?: boolean;
    onRefresh?: () => void;
    onOpen: (resource: Resource) => void;
    /** Long-press, or a tap while a selection is active. */
    onAct: (resources: Resource[]) => void;
    /** The selection drives the sidebar, which lives above this component. */
    onSelectionChange?: (resources: Resource[]) => void;
    /** Threaded to ResourceTable's rows for per-row QuickActions; no context, no quick actions. */
    quickActionsContext?: Omit<MenuSelection, 'resources'>;
    /** e.g. TrashQuickActions, which reads the trash quick-actions point. */
    QuickActionsComponent?: typeof QuickActions;
    /** The folder-view point whose layouts this view offers. */
    viewPoint?: PointIdOf<'folderView'>;
    /** The rows' testID prefix (ResourceRow); a picker sets its own. */
    testIDPrefix?: string;
    /**
     * Owner key for the shared selection store (drive + path + screen).
     * Omitted = local selection state, for pickers: they navigate instead of
     * selecting, and must never read or prune the host list's selection.
     */
    owner?: string;
    /** Picker mode: a single tap activates (opens) the row instead of selecting it. */
    activateOnSingleTap?: boolean;
}) {
    const {viewMode} = usePrefs();
    // The stack keeps the screen you came from mounted. Only the focused list
    // publishes availability / becomes the active selection owner; selection
    // itself is keyed by owner in the store, so mounted lists cannot prune
    // or overwrite each other's selection.
    const focused = useIsFocused();
    logDebug('ResourceList: rendering', resources.length, loading, focused);
    log('ResourceList', {rows: resources.length, loading, focused});
    const {folderView: views} = useExtensionPoint(viewPoint);
    // Global mode (owner given): selection lives in the selection store under
    // this owner's key, so the header bar's Cancel/Select All act on it from
    // outside this component. Local mode (pickers): selection is component
    // state and never touches the store.
    const globalSelection = useSelection(owner ?? '');
    const [localSelected, setLocalSelected] = useState<Resource[]>([]);
    const selected = owner ? globalSelection.resources : localSelected;
    const selectedIds = selected.map((r) => r.id);

    const apply = (next: Resource[]) => {
        if (owner) {
            replaceSelection(owner, next);
        } else {
            setLocalSelected(next);
        }
        onSelectionChange?.(next);
    };

    const toggleSelect = (resource: Resource) => {
        if (owner) {
            const next = toggleSelection(owner, resource);
            onSelectionChange?.(next);
            return;
        }
        apply(
            localSelected.some((r) => r.id === resource.id)
                ? localSelected.filter((r) => r.id !== resource.id)
                : [...localSelected, resource],
        );
    };

    const toggleAll = () => apply(selectedIds.length === resources.length ? [] : resources);

    // Publish what is on screen (for Select All) and prune this owner's
    // selection to it: leaving a folder must not carry its selection into
    // the next one. Keyed by the available ids' signature (a primitive), so
    // the effect only runs when the set of rows actually changes.
    const availableSignature = resources.map((r) => r.id).join(',');
    useEffect(() => {
        if (!owner || !focused) return;
        log('ResourceList publishAvailable/prune', owner, resources.length);
        setActiveOwner(owner);
        publishAvailable(owner, resources);
        pruneSelection(owner, resources);
        // availableSignature captures the row ids `resources` is read for here.
    }, [owner, focused, availableSignature]);

    // A long press acts on the selection if there is one, else on the row itself.
    const act = (resource: Resource) =>
        onAct(
            selectedIds.length
                ? resources.filter((r) => selectedIds.includes(r.id) || r.id === resource.id)
                : [resource],
        );

    if (loading) {
        logDebug('ResourceList: rendering spinner');
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner size='large' />
            </GtkBox>
        );
    }

    const view = views.find((v) => v.name === viewMode) ?? views[0];
    logDebug('ResourceList: selected view', view?.name);
    if (!view) return null;
    const FolderView = view.component;

    return (
        <GtkBox className='flex-1'>
            <FolderView
                resources={resources}
                driveId={quickActionsContext?.driveId}
                selectedIds={selectedIds}
                condensed={view.name === 'resource-table-condensed'}
                refreshing={refreshing}
                onRefresh={onRefresh}
                onOpen={onOpen}
                onAct={act}
                onToggleSelect={toggleSelect}
                onToggleAll={toggleAll}
                onSelect={activateOnSingleTap ? undefined : apply}
                quickActionsContext={quickActionsContext}
                QuickActionsComponent={QuickActionsComponent}
                testIDPrefix={testIDPrefix}
                activateOnSingleTap={activateOnSingleTap}
            />
            <GtkBox className=''>
                <ListInfo resources={resources} />
            </GtkBox>
        </GtkBox>
    );
}
