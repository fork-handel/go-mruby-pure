import {memo, useCallback, useEffect, useId, useMemo, useRef, useState} from 'react';
import {type LayoutChangeEvent, View, type ViewInstance} from 'react-native';
import {InterceptingGestureDetector, usePanGesture, VirtualGestureDetector} from 'react-native-gesture-handler';
import Animated, {interpolateColor, useAnimatedStyle, useSharedValue, withTiming} from 'react-native-reanimated';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';

import type {Task} from '@/client/tasks/api';
import TasksDragStore, {type TaskDragState} from '@/store/tasks_drag_store';
import {flatten, type Move, nest, resolveTaskDrop, type Row, subtree, type TaskDropTarget} from '@/utils/tasks/tree';
import {TaskRow, type TaskRowActions} from './TaskRow';
import {useTaskDragSurface} from './TaskDragSurface';

const INDENT = 28;
const EDGE = 64;
type Rect = {x: number; y: number; width: number; height: number};

interface TaskListProps {
    title: string;
    tasks: Task[];
    /** Only manually ordered views expose Planify's insertion targets. */
    reorder: boolean;
    onToggle: (task: Task) => void;
    onPin: (task: Task) => void;
    onMove: (move: Move) => void;
    onSelect?: (task: Task) => void;
    actions?: TaskRowActions;
}

/** Planify's task drag: row snapshot, row-body nesting, insertion area, and edge scroll. */
export function TaskList({title, tasks, reorder, onToggle, onPin, onMove, onSelect, actions}: TaskListProps) {
    const listId = useId();
    const surface = useTaskDragSurface();
    const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
    const [expanded, setExpanded] = useState<Set<number>>(new Set());
    const [session, setSession] = useState<TaskDragState>(() => TasksDragStore.getState());
    const [sourceHeight, setSourceHeight] = useState(32);
    const tree = useMemo(() => nest(tasks), [tasks]);
    const rows = useMemo(() => flatten(tree, collapsed), [tree, collapsed]);
    const own = useMemo(
        () => (session?.listId === listId ? subtree(tree, session.taskId) : new Set<number>()),
        [session?.listId, session?.taskId, listId, tree],
    );
    const latest = useRef({tree, rows, tasks, reorder, onMove});
    latest.current = {tree, rows, tasks, reorder, onMove};

    const rowsRef = useRef<ViewInstance>(null);
    const rowRects = useRef(new Map<number, {y: number; height: number}>());
    const rowViews = useRef(new Map<number, ViewInstance>());
    const endView = useRef<ViewInstance>(null);
    const origin = useRef({x: 0, y: 0, width: 0, scrollY: 0});
    const pointer = useRef({x: 0, y: 0});
    const scrollSpeed = useRef(0);
    const scrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        const subscription = TasksDragStore.observe().subscribe(setSession);
        return () => {
            subscription.unsubscribe();
            if (scrollTimer.current) clearInterval(scrollTimer.current);
            TasksDragStore.clear(listId);
        };
    }, [listId]);

    const updateTarget = useCallback(
        (absoluteX: number, absoluteY: number) => {
            const state = TasksDragStore.getState();
            if (!state || state.listId !== listId || state.phase !== 'dragging') return;
            const {rows, tree, reorder} = latest.current;
            const sourceTree = subtree(tree, state.taskId);
            const pos = origin.current;
            const contentY = absoluteY - pos.y + surface.scrollY.current - pos.scrollY;
            if (absoluteX < pos.x || absoluteX > pos.x + pos.width) {
                TasksDragStore.hover(listId, null);
                return;
            }

            let target: TaskDropTarget | null = null;
            for (const row of rows) {
                const id = row.task.id!;
                const rect = rowRects.current.get(id);
                if (!rect || contentY < rect.y || contentY >= rect.y + rect.height) {
                    continue;
                }
                if (sourceTree.has(id)) break;
                const inGap =
                    state.target?.kind === 'before' && state.target.taskId === id && contentY < rect.y + sourceHeight;
                if (reorder && (inGap || contentY - rect.y < Math.min(32, rect.height * 0.25))) {
                    target = {kind: 'before', taskId: id};
                } else {
                    target = {kind: 'subtask', taskId: id};
                }
                break;
            }

            if (!target && rows.length) {
                const last = rows[rows.length - 1];
                const rect = rowRects.current.get(last.task.id!);
                if (rect && contentY >= rect.y + rect.height) {
                    target = {kind: 'end', parentId: null};
                }
            }
            if (target && !resolveTaskDrop(tree, state.taskId, target, reorder)) {
                target = null;
            }
            TasksDragStore.hover(listId, target);
        },
        [listId, sourceHeight, surface],
    );

    const stopScroll = useCallback(() => {
        scrollSpeed.current = 0;
        if (scrollTimer.current) clearInterval(scrollTimer.current);
        scrollTimer.current = null;
    }, []);

    const move = useCallback(
        (dx: number, dy: number, absoluteX: number, absoluteY: number) => {
            surface.movePreview(dx, dy);
            pointer.current = {x: absoluteX, y: absoluteY};
            updateTarget(absoluteX, absoluteY);

            const view = surface.viewport.current;
            const top = absoluteY - view.y;
            const bottom = view.y + view.height - absoluteY;
            scrollSpeed.current =
                top < EDGE
                    ? -Math.max(0, (EDGE - top) / EDGE) * 10
                    : bottom < EDGE
                      ? Math.max(0, (EDGE - bottom) / EDGE) * 10
                      : 0;
            if (scrollSpeed.current === 0) {
                stopScroll();
            } else if (!scrollTimer.current) {
                scrollTimer.current = setInterval(() => {
                    surface.scrollBy(scrollSpeed.current);
                    updateTarget(pointer.current.x, pointer.current.y);
                }, 16);
            }
        },
        [surface, stopScroll, updateTarget],
    );

    const begin = useCallback(
        (id: number, rect: Rect) => {
            const {rows} = latest.current;
            const row = rows.find((entry) => entry.task.id === id);
            if (!row) return;
            setSourceHeight(rect.height);
            TasksDragStore.begin(listId, id);
            surface.startPreview(row, rect, expanded.has(id));
            rowsRef.current?.measureInWindow((x, y, width) => {
                origin.current = {x, y, width, scrollY: surface.scrollY.current};
            });
        },
        [expanded, listId, surface],
    );

    const end = useCallback(
        (cancelled: boolean) => {
            stopScroll();
            const state = TasksDragStore.finish(listId);
            if (!state) return;
            const clear = () => TasksDragStore.clear(listId);
            if (cancelled || !state.target) {
                surface.finishPreview(undefined, clear);
                return;
            }
            const {tree, reorder, onMove} = latest.current;
            const result = resolveTaskDrop(tree, state.taskId, state.target, reorder);
            if (!result) {
                surface.finishPreview(undefined, clear);
                return;
            }

            const targetId = state.target.kind === 'end' ? null : state.target.taskId;
            const targetView = targetId === null ? endView.current : rowViews.current.get(targetId);
            if (targetView) {
                targetView.measureInWindow((x, y, width, height) => {
                    surface.finishPreview(
                        {
                            x,
                            y: state.target?.kind === 'before' ? y - sourceHeight : y,
                            width,
                            height,
                        },
                        clear,
                    );
                });
            } else {
                surface.finishPreview(undefined, clear);
            }
            if (state.target.kind === 'subtask') {
                const parentId = state.target.taskId;
                setCollapsed((current) => new Set([...current].filter((id) => id !== parentId)));
            }
            onMove(result);
        },
        [listId, sourceHeight, stopScroll, surface],
    );

    const toggleOpen = useCallback((id: number) => {
        setCollapsed((current) => {
            const next = new Set(current);
            if (!next.delete(id)) next.add(id);
            return next;
        });
    }, []);

    if (!tasks.length) {
        return <AdwStatusPage icon='list-todo' title='Nothing here' description='No tasks match this view.' compact />;
    }

    return (
        <AdwPreferencesGroup title={title}>
            <InterceptingGestureDetector>
                <View ref={rowsRef}>
                    {rows.map((row) => {
                        const id = row.task.id!;
                        const target =
                            session?.listId === listId && session.phase === 'dragging' ? session.target : null;
                        return (
                            <TaskItem
                                key={id}
                                row={row}
                                hidden={own.has(id)}
                                gap={target?.kind === 'before' && target.taskId === id ? sourceHeight : 0}
                                nesting={target?.kind === 'subtask' && target.taskId === id}
                                onLayout={(event) => {
                                    const {y, height} = event.nativeEvent.layout;
                                    if (height > 0) rowRects.current.set(id, {y, height});
                                }}
                                setView={(view) => {
                                    if (view) rowViews.current.set(id, view);
                                    else rowViews.current.delete(id);
                                }}
                                onBegin={begin}
                                onMove={move}
                                onEnd={end}
                                open={!collapsed.has(id)}
                                expanded={expanded.has(id)}
                                onExpandedChange={(value) =>
                                    setExpanded((current) => {
                                        const next = new Set(current);
                                        if (value) next.add(id);
                                        else next.delete(id);
                                        return next;
                                    })
                                }
                                onToggleOpen={toggleOpen}
                                onToggle={onToggle}
                                onPin={onPin}
                                onSelect={onSelect}
                                actions={actions}
                            />
                        );
                    })}
                    {session?.listId === listId && session.phase === 'dragging' ? (
                        <View
                            ref={endView}
                            className='rounded-xl bg-accent-bg-color/10'
                            style={{
                                height: session.target?.kind === 'end' ? sourceHeight : 30,
                                marginStart: 28,
                            }}
                        />
                    ) : null}
                </View>
            </InterceptingGestureDetector>
        </AdwPreferencesGroup>
    );
}

interface TaskItemProps {
    row: Row;
    hidden: boolean;
    gap: number;
    nesting: boolean;
    open: boolean;
    expanded: boolean;
    onExpandedChange: (expanded: boolean) => void;
    onLayout: (event: LayoutChangeEvent) => void;
    setView: (view: ViewInstance | null) => void;
    onBegin: (id: number, rect: Rect) => void;
    onMove: (dx: number, dy: number, absoluteX: number, absoluteY: number) => void;
    onEnd: (cancelled: boolean) => void;
    onToggleOpen: (id: number) => void;
    onToggle: (task: Task) => void;
    onPin: (task: Task) => void;
    onSelect?: (task: Task) => void;
    actions?: TaskRowActions;
}

const TaskItem = memo(function TaskItem({
    row,
    hidden,
    gap,
    nesting,
    open,
    expanded,
    onExpandedChange,
    onLayout,
    setView,
    onBegin,
    onMove,
    onEnd,
    onToggleOpen,
    onToggle,
    onPin,
    onSelect,
    actions,
}: TaskItemProps) {
    const id = row.task.id!;
    const rowRef = useRef<ViewInstance>(null);
    const measuredHeight = useSharedValue(0);
    const gapValue = useSharedValue(0);
    const hiddenValue = useSharedValue(0);
    const nestValue = useSharedValue(0);

    useEffect(() => {
        gapValue.value = withTiming(gap, {duration: 200});
    }, [gap, gapValue]);
    useEffect(() => {
        hiddenValue.value = withTiming(hidden ? 1 : 0, {duration: 200});
    }, [hidden, hiddenValue]);
    useEffect(() => {
        nestValue.value = withTiming(nesting ? 1 : 0, {duration: 150});
    }, [nesting, nestValue]);
    useEffect(() => {
        setView(rowRef.current);
        return () => setView(null);
    }, [setView]);

    const gapStyle = useAnimatedStyle(() => ({
        height: gapValue.value,
        opacity: gapValue.value > 0 ? 1 : 0,
    }));
    const rowStyle = useAnimatedStyle(() => ({
        height: hiddenValue.value > 0 ? Math.max(0, measuredHeight.value * (1 - hiddenValue.value)) : undefined,
        opacity: 1 - hiddenValue.value,
        backgroundColor: interpolateColor(nestValue.value, [0, 1], ['transparent', 'rgba(120,174,237,0.12)']),
        borderColor: interpolateColor(nestValue.value, [0, 1], ['transparent', 'rgba(120,174,237,0.35)']),
    }));

    const pan = usePanGesture({
        activateAfterLongPress: 220,
        minDistance: 3,
        runOnJS: true,
        onActivate: () => {
            rowRef.current?.measureInWindow((x, y, width, measuredHeight) =>
                onBegin(id, {x, y, width, height: measuredHeight}),
            );
        },
        onUpdate: (event) => onMove(event.translationX, event.translationY, event.absoluteX, event.absoluteY),
        onDeactivate: (event) => onEnd(event.canceled),
        onFinalize: (event) => {
            if (event.canceled) onEnd(true);
        },
    });

    return (
        <View onLayout={onLayout}>
            <Animated.View className='rounded-xl border border-transparent' style={gapStyle} pointerEvents='none'>
                <View
                    className='flex-1 rounded-xl bg-accent-bg-color/10'
                    style={{marginStart: row.depth * INDENT + 27}}
                />
            </Animated.View>
            <Animated.View
                style={[
                    {
                        overflow: 'hidden',
                        marginStart: row.depth * INDENT,
                        borderWidth: 1,
                        borderRadius: 12,
                    },
                    rowStyle,
                ]}
            >
                <VirtualGestureDetector gesture={pan} touchAction='pan-y'>
                    <View
                        ref={rowRef}
                        onLayout={(event) => {
                            if (!hidden && event.nativeEvent.layout.height > 0) {
                                measuredHeight.value = event.nativeEvent.layout.height;
                            }
                        }}
                        style={{cursor: 'grab', userSelect: 'none'} as object}
                    >
                        <TaskRow
                            task={row.task}
                            open={open}
                            expanded={expanded}
                            onExpandedChange={onExpandedChange}
                            onOpen={() => onToggleOpen(id)}
                            onToggle={() => onToggle(row.task)}
                            onPin={() => onPin(row.task)}
                            onSelect={onSelect ? () => onSelect(row.task) : undefined}
                            actions={actions}
                        />
                    </View>
                </VirtualGestureDetector>
            </Animated.View>
        </View>
    );
});
