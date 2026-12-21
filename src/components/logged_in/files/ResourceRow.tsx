import {GLOBAL_FILES_RESOURCE_TABLE_ACTIONS} from '@plaatfm/extension-system/extension-points';
import {useEffect, useMemo, useRef} from 'react';
import {Platform} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import type {ActionContext, FileAction} from '@/actions';
import type {Resource} from '@/api/rest/webdav';
import Avatars from '@/components/Avatars/Avatars';
import GtkColumnViewRow from '@plaatfm/ui/GtkColumnViewRow';
import ContextActions from '@/components/logged_in/files/ContextActions';
import ContextMenuQuickAction from '@/components/logged_in/files/ContextMenuQuickAction';
import QuickActions from '@/components/logged_in/files/QuickActions';
import ResourceIcon from '@/components/logged_in/files/ResourceIcon';
import ResourceLink from '@/components/logged_in/files/ResourceLink';
import ResourceName from '@/components/logged_in/files/ResourceName';
import ResourceSize from '@/components/logged_in/files/ResourceSize';
import ResourceStatusIndicators from '@/components/logged_in/files/ResourceStatusIndicators';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * A resource's cells inside one GtkColumnViewRow. The inline actions stay
 * hidden until the row is hovered, so the list is not a wall of icons.
 */
export default function ResourceRow({
    resource,
    driveId,
    selected,
    selectable = true,
    condensed = false,
    onPress,
    onLongPress,
    onDoubleClick,
    onToggleSelect,
    onDragStart,
    quickActionsContext,
    quickActions,
    QuickActionsComponent = QuickActions,
    testIDPrefix: _testIDPrefix = 'resource',
}: {
    resource: Resource;
    /** Lets the icon load the server's thumbnail; see ResourceIcon.tsx. */
    driveId?: string;
    selected: boolean;
    selectable?: boolean;
    condensed?: boolean;
    onPress: () => void;
    onLongPress: () => void;
    onDoubleClick?: () => void;
    onToggleSelect: () => void;
    /** useResourceViewDrag.ts's `dragStart` — web only, see the effect below. */
    onDragStart?: (event: DragEvent) => void;
    /** No context, no quick actions — plain row. */
    quickActionsContext?: Omit<ActionContext, 'resources'>;
    quickActions?: FileAction[];
    /** e.g. TrashQuickActions, which defaults `actions` to TRASH_ACTIONS. */
    QuickActionsComponent?: typeof QuickActions;
    /** Kept for callers; rows are identified by resource name alone (testID-only suite). */
    testIDPrefix?: string;
}) {
    // react-native-web renders this Pressable to a real <div>, so the same
    // `Platform.OS === "web"` escape hatch DropZone.tsx uses wires the browser's
    // native `dragstart` straight to it. React Native has no drag primitives.
    const rowRef = useRef<HTMLElement | null>(null);
    useEffect(() => {
        if (Platform.OS !== 'web' || !onDragStart) return;
        const el = rowRef.current;
        if (!el) return;
        el.draggable = true;
        el.addEventListener('dragstart', onDragStart);
        return () => el.removeEventListener('dragstart', onDragStart);
    }, [onDragStart]);

    // Fine-pointer (Nautilus-like): single click selects, double click opens.
    // The single tap fires immediately — it must not be held waiting for
    // double-tap failure, or every selection lags by the double-tap window.
    // On web, GtkButton's dblclick listener handles the open; on native the
    // double-tap below does.
    const tapGesture = useMemo(() => {
        if (!onDoubleClick) return undefined;
        const doubleTap = Gesture.Tap()
            .numberOfTaps(2)
            .maxDelay(300)
            .runOnJS(true)
            .onEnd((_e, success) => {
                if (success) onDoubleClick();
            });
        const singleTap = Gesture.Tap()
            .numberOfTaps(1)
            .runOnJS(true)
            .onEnd((_e, success) => {
                if (success) onPress();
            });
        return Gesture.Exclusive(doubleTap, singleTap);
    }, [onDoubleClick, onPress]);

    const row = (
        <GtkColumnViewRow
            ref={rowRef}
            testID={resource.name}
            selected={selected}
            condensed={condensed}
            selectable={selectable}
            selectLabel={`Select ${resource.name}`}
            // Fine pointer: Gesture Handler tap/double-tap owns activation so the
            // first click of a double-click never selects. Coarse uses Pressable.
            onPress={tapGesture ? undefined : onPress}
            onDoubleClick={onDoubleClick}
            onLongPress={onLongPress}
            onToggleSelect={onToggleSelect}
        >
            <GtkBox className='min-w-0 flex-1 flex-row items-center'>
                <ResourceLink
                    resource={resource}
                    onPress={onPress}
                    // Fine pointer: the row owns click/dblclick timing; avoid a nested
                    // button stealing the click and selecting before double-click opens.
                    clickable={!onDoubleClick}
                >
                    <ResourceIcon resource={resource} driveId={driveId} />
                    <GtkBox className='min-w-0 flex-1 pl-3'>
                        <ResourceName resource={resource} />
                    </GtkBox>
                </ResourceLink>
            </GtkBox>

            <ResourceStatusIndicators resource={resource} />

            <GtkBox className='hidden w-[84px] items-end sm:flex'>
                <ResourceSize size={resource.type === 'folder' ? Number.NaN : resource.size} />
            </GtkBox>
            <GtkBox className='hidden w-[104px] items-end md:flex'>
                <GtkLabel variant='dim-label' className='tabular-nums'>
                    {resource.mtime ? new Date(resource.mtime).toLocaleDateString() : '--'}
                </GtkLabel>
            </GtkBox>

            {resource.sharedBy?.length || resource.sharedWith?.length ? (
                <GtkBox className='hidden w-16 items-end sm:flex'>
                    <Avatars
                        items={(resource.sharedBy?.length ? resource.sharedBy : resource.sharedWith!).map((s) => ({
                            userId: s.id ?? s.displayName ?? '',
                            userName: s.displayName ?? s.id ?? '',
                        }))}
                        maxDisplayed={3}
                        width={24}
                    />
                </GtkBox>
            ) : null}

            {quickActionsContext ? (
                <GtkBox className='flex-row items-center'>
                    <QuickActions
                        resource={resource}
                        context={quickActionsContext}
                        point={GLOBAL_FILES_RESOURCE_TABLE_ACTIONS}
                    />
                    <QuickActionsComponent resource={resource} context={quickActionsContext} actions={quickActions} />
                    <ContextMenuQuickAction item={resource}>
                        {(close) => (
                            <ContextActions
                                context={{...quickActionsContext, resources: [resource]}}
                                onActionRun={close}
                            />
                        )}
                    </ContextMenuQuickAction>
                </GtkBox>
            ) : null}
        </GtkColumnViewRow>
    );

    return tapGesture ? <GestureDetector gesture={tapGesture}>{row}</GestureDetector> : row;
}
