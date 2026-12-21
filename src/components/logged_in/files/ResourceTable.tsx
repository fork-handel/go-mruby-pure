import {useMemo, useRef, useState} from 'react';
import {Platform, RefreshControl} from 'react-native';
import {flushSync} from 'react-dom';
import {Gesture, GestureDetector, MouseButton} from 'react-native-gesture-handler';
import {setSort} from '@/store/prefs_store';
import {usePrefs} from '@/hooks/prefs';
import type {ActionContext, FileAction} from '@/actions';
import type {Resource} from '@/api/rest/webdav';
import {GtkColumnViewHeader, type GtkColumn} from '@plaatfm/ui/GtkColumnView';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import {FlashList} from '@shopify/flash-list';
import ResourceGhostElement from '@/components/logged_in/files/ResourceGhostElement';
import ResourceRow from '@/components/logged_in/files/ResourceRow';
import QuickActions from '@/components/logged_in/files/QuickActions';
import GtkBox from '@plaatfm/ui/GtkBox';
import {useIsCoarsePointer} from '@/hooks/pointer';
import {resourceCellKey} from '@/utils/resources';

import {debug} from '@plaatfm/ui/debug';

const log = debug('plaat:render');

const COLUMNS: GtkColumn[] = [
    {key: 'name', label: 'Name', className: 'min-w-0 flex-1'},
    {key: 'size', label: 'Size', className: 'hidden w-[84px] justify-end sm:flex'},
    {key: 'mtime', label: 'Modified', className: 'hidden w-[104px] justify-end md:flex'},
];

/** ResourceTable.vue, in both its default and `condensed` variants. */
export default function ResourceTable({
    resources,
    driveId,
    selectedIds,
    condensed = false,
    refreshing,
    onRefresh,
    onOpen,
    onAct,
    onToggleSelect,
    onToggleAll,
    onSelect,
    quickActionsContext,
    quickActions,
    QuickActionsComponent = QuickActions,
    testIDPrefix,
    activateOnSingleTap = false,
}: {
    resources: Resource[];
    /** Threaded to the icon so a previewable file shows its thumbnail. */
    driveId?: string;
    selectedIds: string[];
    condensed?: boolean;
    refreshing?: boolean;
    onRefresh?: () => void;
    onOpen: (resource: Resource) => void;
    onAct: (resource: Resource) => void;
    onToggleSelect: (resource: Resource) => void;
    onToggleAll: () => void;
    /** Bulk selection (rubberband). */
    onSelect?: (resources: Resource[]) => void;
    /** Per-row QuickActions, off unless a caller has an ActionContext to give. */
    quickActionsContext?: Omit<ActionContext, 'resources'>;
    quickActions?: FileAction[];
    /** e.g. TrashQuickActions, which defaults `actions` to TRASH_ACTIONS. */
    QuickActionsComponent?: typeof QuickActions;
    /** ResourceRow's testID prefix. */
    testIDPrefix?: string;
    /** Picker mode: a single tap opens the row instead of selecting it. */
    activateOnSingleTap?: boolean;
}) {
    // useResourceViewDrag.ts's ghostElement/dragItem/dragSelection: web only —
    // React Native has no dragstart/setDragImage (see ResourceGhostElement.tsx),
    // but react-native-web renders a real DOM node, so the same `Platform.OS
    // === "web"` escape hatch DropZone.tsx/ResourceUpload.tsx use gets it a
    // real drag image. `flushSync` forces the ghost's content to paint before
    // `setDragImage` reads the node, same as Vue's `await nextTick()`.
    const {sortBy, sortDir} = usePrefs();
    log('ResourceTable render', {rows: resources.length, selected: selectedIds.length});
    const ghostRef = useRef<HTMLElement | null>(null);
    const [dragPreview, setDragPreview] = useState<Resource[]>([]);
    const coarse = useIsCoarsePointer();

    // Fine-pointer rubberband (marquee) selection, Nautilus-like: drag on the
    // list background selects rows whose bounds intersect the rect.
    // Rows are full-width and uniform height; use index * rowHeight for hit tests
    // (FlashList item onLayout y is relative to the cell, not list content).
    const rowH = useRef(0);
    const scrollY = useRef(0);
    const [marquee, setMarquee] = useState<{x: number; y: number; w: number; h: number} | null>(null);
    // Start stored in content coords so scroll math is stable.
    const marqueeStart = useRef({x: 0, cy: 0, cancelled: false});

    const contentRowIndex = (contentY: number) => {
        const h = rowH.current;
        if (h <= 0) return -1;
        const idx = Math.floor(contentY / h);
        return idx >= 0 && idx < resources.length ? idx : -1;
    };

    const beginMarquee = (x: number, y: number) => {
        const cy = y + scrollY.current;
        // Background-only (Nautilus-like): starting on a row is item interaction.
        if (contentRowIndex(cy) !== -1) {
            marqueeStart.current = {x, cy, cancelled: true};
            return;
        }
        marqueeStart.current = {x, cy, cancelled: false};
        setMarquee({x, y, w: 0, h: 0});
    };
    const updateMarquee = (x: number, y: number) => {
        const s = marqueeStart.current;
        if (s.cancelled || !onSelect) return;
        const cy = y + scrollY.current;
        const left = Math.min(s.x, x);
        const top = Math.min(s.cy, cy);
        const rect = {x: left, y: top, w: Math.abs(x - s.x), h: Math.abs(cy - s.cy)};
        // Display in viewport coords.
        setMarquee({x: rect.x, y: rect.y - scrollY.current, w: rect.w, h: rect.h});
        if (rect.w < 4 && rect.h < 4) return;
        const h = rowH.current;
        if (h <= 0) return;
        const topC = rect.y;
        const bottomC = rect.y + rect.h;
        const first = Math.max(0, Math.floor(topC / h));
        const last = Math.min(resources.length - 1, Math.floor((bottomC - 0.01) / h));
        const hit = new Set<string>();
        for (let i = first; i <= last; i++) {
            const rowTop = i * h;
            const rowBottom = rowTop + h;
            if (rowTop < bottomC && rowBottom > topC) hit.add(resources[i].id);
        }
        // Plain drag replaces selection (Nautilus default).
        onSelect(resources.filter((r) => hit.has(r.id)));
    };
    const endMarquee = () => setMarquee(null);

    const marqueePan = useMemo(() => {
        if (coarse || !onSelect) return undefined;
        return Gesture.Pan()
            .mouseButton(MouseButton.LEFT)
            .activeOffsetX([-8, 8])
            .activeOffsetY([-8, 8])
            .runOnJS(true)
            .onBegin((e) => beginMarquee(e.x, e.y))
            .onUpdate((e) => updateMarquee(e.x, e.y))
            .onFinalize(() => endMarquee());
    }, [coarse, onSelect, resources, selectedIds]);

    const handleDragStart = (resource: Resource) => (event: DragEvent) => {
        if (Platform.OS !== 'web' || !event.dataTransfer) return;
        const preview = selectedIds.includes(resource.id)
            ? resources.filter((r) => selectedIds.includes(r.id))
            : [resource];
        flushSync(() => setDragPreview(preview));
        if (ghostRef.current) {
            event.dataTransfer.setDragImage(ghostRef.current, 0, 0);
            event.dataTransfer.effectAllowed = 'move';
        }
    };

    const listBody = (
        <GtkBox className='relative flex-1'>
            {/* FlashList does not reorder already-rendered cells when the same
          keys arrive in a new order (a pure re-sort); remounting on the
          sort signature is the targeted fix (spec 11.7). */}
            <FlashList
                key={`${sortBy}:${sortDir}`}
                data={resources}
                keyExtractor={resourceCellKey}
                contentContainerStyle={{paddingHorizontal: 14, flexGrow: 1}}
                refreshControl={
                    onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined
                }
                onScroll={(e) => {
                    scrollY.current = e.nativeEvent.contentOffset.y;
                }}
                scrollEventThrottle={16}
                ListEmptyComponent={<AdwStatusPage icon='inbox' title='No resources found.' />}
                renderItem={({item}) => (
                    <GtkBox
                        onLayout={(e) => {
                            const {height} = e.nativeEvent.layout;
                            if (height > 0) rowH.current = height;
                        }}
                    >
                        <ResourceRow
                            driveId={driveId}
                            resource={item}
                            condensed={condensed}
                            selected={selectedIds.includes(item.id)}
                            selectable={!activateOnSingleTap}
                            // Fine pointer: Gesture tap vs double-tap (Nautilus-like).
                            onPress={() => (coarse || activateOnSingleTap ? onOpen(item) : onToggleSelect(item))}
                            onDoubleClick={coarse ? undefined : () => onOpen(item)}
                            onLongPress={() => onAct(item)}
                            onToggleSelect={() => onToggleSelect(item)}
                            onDragStart={handleDragStart(item)}
                            quickActionsContext={quickActionsContext}
                            quickActions={quickActions}
                            QuickActionsComponent={QuickActionsComponent}
                            testIDPrefix={testIDPrefix}
                        />
                    </GtkBox>
                )}
            />
            {marquee && marquee.w > 2 && marquee.h > 2 ? (
                <GtkBox
                    pointerEvents='none'
                    className='absolute z-10 border border-accent-bg-color bg-[color-mix(in_srgb,var(--color-accent-bg-color)_20%,transparent)]'
                    style={{left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h}}
                />
            ) : null}
        </GtkBox>
    );

    return (
        <>
            <GtkBox className='flex-1'>
                <GtkBox className='px-3.5'>
                    <GtkColumnViewHeader
                        columns={COLUMNS}
                        sortKey={sortBy}
                        sortAscending={sortDir === 'asc'}
                        onSort={(key) => setSort(key as typeof sortBy)}
                        selectable={!activateOnSingleTap}
                        allSelected={resources.length > 0 && selectedIds.length === resources.length}
                        someSelected={selectedIds.length > 0}
                        onToggleAll={onToggleAll}
                    />
                </GtkBox>
                {marqueePan ? <GestureDetector gesture={marqueePan}>{listBody}</GestureDetector> : listBody}
            </GtkBox>
            {Platform.OS === 'web' ? (
                <GtkBox ref={ghostRef as never} style={{position: 'absolute', left: -9999, top: -9999}}>
                    <ResourceGhostElement previewItems={dragPreview} />
                </GtkBox>
            ) : null}
        </>
    );
}
