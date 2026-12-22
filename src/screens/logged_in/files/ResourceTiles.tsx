import {useMemo, useRef, useState} from 'react';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import {FlashList} from '@shopify/flash-list';
import {RefreshControl} from 'react-native';
import {Gesture, GestureDetector, MouseButton} from 'react-native-gesture-handler';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import ResourceTile from '@/screens/logged_in/files/ResourceTile';
import GtkBox from '@plaatfm/ui/GtkBox';
import {useIsCoarsePointer} from '@/hooks/pointer';
import {usePrefs} from '@/hooks/prefs';
import {resourceCellKey} from '@plaatfm/core/utils/resources';

const COLUMNS = 4;

/** Grid view, styled after Nautilus: 18px padding, 6px spacing between cells. */
export default function ResourceTiles({
    resources,
    driveId,
    selectedIds,
    refreshing,
    onRefresh,
    onOpen,
    onAct,
    onToggleSelect,
    onSelect,
    activateOnSingleTap = false,
}: {
    resources: Resource[];
    /** Threaded to the icon so a previewable file shows its thumbnail. */
    driveId?: string;
    selectedIds: string[];
    refreshing?: boolean;
    onRefresh?: () => void;
    onOpen: (resource: Resource) => void;
    onAct: (resource: Resource) => void;
    onToggleSelect: (resource: Resource) => void;
    /** Bulk selection (rubberband). */
    onSelect?: (resources: Resource[]) => void;
    /** Picker mode: a single tap opens the row instead of selecting it. */
    activateOnSingleTap?: boolean;
}) {
    const coarse = useIsCoarsePointer();
    const {sortBy, sortDir} = usePrefs();

    // Fine-pointer rubberband (marquee) selection for grid.
    // Compute tile rects from index + measured cell size (FlashList cell onLayout
    // coords are cell-relative, so per-item x/y is not reliable for grid math).
    const scrollY = useRef(0);
    const cellH = useRef(0);
    const contentW = useRef(0);
    const [marquee, setMarquee] = useState<{x: number; y: number; w: number; h: number} | null>(null);
    // Start stored in content coords (relative to list content, inside padding).
    const marqueeStart = useRef({cx: 0, cy: 0, cancelled: false});
    const PAD = 18; // container padding

    const cellW = () => (contentW.current > 0 ? contentW.current / COLUMNS : 0);

    const tileRect = (index: number) => {
        const w = cellW();
        const h = cellH.current;
        if (w <= 0 || h <= 0) return null;
        const col = index % COLUMNS;
        const row = Math.floor(index / COLUMNS);
        return {x: col * w, y: row * h, w, h};
    };

    const pointHitsTile = (cx: number, cy: number) => {
        const w = cellW();
        const h = cellH.current;
        if (w <= 0 || h <= 0) return false;
        const col = Math.floor(cx / w);
        const row = Math.floor(cy / h);
        if (col < 0 || col >= COLUMNS || row < 0) return false;
        const index = row * COLUMNS + col;
        return index >= 0 && index < resources.length;
    };

    const beginMarquee = (x: number, y: number) => {
        const cx = x - PAD;
        const cy = y - PAD + scrollY.current;
        if (pointHitsTile(cx, cy)) {
            marqueeStart.current = {cx, cy, cancelled: true};
            return;
        }
        marqueeStart.current = {cx, cy, cancelled: false};
        setMarquee({x, y, w: 0, h: 0});
    };
    const updateMarquee = (x: number, y: number) => {
        const s = marqueeStart.current;
        if (s.cancelled || !onSelect) return;
        const cx = x - PAD;
        const cy = y - PAD + scrollY.current;
        const left = Math.min(s.cx, cx);
        const top = Math.min(s.cy, cy);
        const rect = {x: left, y: top, w: Math.abs(cx - s.cx), h: Math.abs(cy - s.cy)};
        setMarquee({x: rect.x + PAD, y: rect.y + PAD - scrollY.current, w: rect.w, h: rect.h});
        if (rect.w < 4 && rect.h < 4) return;
        const hit = new Set<string>();
        resources.forEach((r, i) => {
            const b = tileRect(i);
            if (!b) return;
            const overlap = b.x < rect.x + rect.w && b.x + b.w > rect.x && b.y < rect.y + rect.h && b.y + b.h > rect.y;
            if (overlap) hit.add(r.id);
        });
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

    const body = (
        <GtkBox className='relative flex-1 p-[18px]'>
            {/* Remount on sort change: FlashList does not reorder existing cells
          for a pure re-sort of the same keys (spec 11.7). */}
            <FlashList
                key={`${sortBy}:${sortDir}`}
                // So an empty list still gives AdwStatusPage a box to centre in.
                contentContainerStyle={{flexGrow: 1}}
                data={resources}
                numColumns={COLUMNS}
                keyExtractor={resourceCellKey}
                onLayout={(e) => {
                    contentW.current = e.nativeEvent.layout.width;
                }}
                onScroll={(e) => {
                    scrollY.current = e.nativeEvent.contentOffset.y;
                }}
                scrollEventThrottle={16}
                refreshControl={
                    onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined
                }
                ListEmptyComponent={<AdwStatusPage icon='folder-open' title='No resources found.' />}
                renderItem={({item}) => (
                    <GtkBox
                        className='flex-1 p-[3px]'
                        onLayout={(e) => {
                            const {height} = e.nativeEvent.layout;
                            if (height > 0) cellH.current = height;
                        }}
                    >
                        <ResourceTile
                            driveId={driveId}
                            resource={item}
                            selected={selectedIds.includes(item.id)}
                            selectable={!activateOnSingleTap}
                            // Fine pointer: Gesture tap vs double-tap (Nautilus-like).
                            onPress={() => (coarse || activateOnSingleTap ? onOpen(item) : onToggleSelect(item))}
                            onDoubleClick={coarse ? undefined : () => onOpen(item)}
                            onLongPress={() => onAct(item)}
                            onToggleSelect={() => onToggleSelect(item)}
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

    return marqueePan ? <GestureDetector gesture={marqueePan}>{body}</GestureDetector> : body;
}
