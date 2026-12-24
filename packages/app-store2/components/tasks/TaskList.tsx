import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import ReorderableList, { reorderItems, useReorderableDrag, type ReorderableListReorderEvent } from 'react-native-reorderable-list';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkImage from '@plaatfm/ui/GtkImage';

import type { Task } from '@/client/tasks/api';
import { TaskRow, type TaskRowActions } from './TaskRow';
import { flatten, landing, nest, subtree, type Move, type Row } from '@/utils/tasks/tree';

const INDENT = 28;

interface TaskListProps {
  title: string;
  tasks: Task[];
  /** Whether the list is in its own order, so a drop is also a position. Making a task a subtask, or a top-level one again, works anywhere. */
  reorder: boolean;
  onToggle: (task: Task) => void;
  onPin: (task: Task) => void;
  onMove: (move: Move) => void;
  onSelect?: (task: Task) => void;
  actions?: TaskRowActions;
}

/**
 * A view's tasks as a tree, drawn flat. The dragging up and down is react-native-reorderable-list's (its gesture, its
 * animation of the rows making way, its scrolling at the edges). A task is held by its handle, and how far the handle is
 * taken sideways is what makes it a subtask, or a top-level task again.
 */
export function TaskList({ title, tasks, reorder, onToggle, onPin, onMove, onSelect, actions }: TaskListProps) {
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const tree = useMemo(() => nest(tasks), [tasks]);
  const rows = useMemo(() => flatten(tree, collapsed), [tree, collapsed]);

  // The dragged task and how far its handle has gone sideways: read by its row, which shows the depth it would take.
  const dragging = useSharedValue(-1);
  const dx = useSharedValue(0);

  const latest = useRef({ rows, tree, tasks, reorder, onMove });
  latest.current = { rows, tree, tasks, reorder, onMove };

  /** The task has been dropped at `to` (as `from === to` when it only moved sideways). */
  const drop = useCallback((from: number, to: number) => {
    const { rows, tree, tasks, reorder, onMove } = latest.current;
    const sideways = dx.value;
    dragging.value = -1;
    dx.value = 0;

    const row = rows[from];
    if (!row) return;
    const task = tasks.find((t) => t.id === row.task.id);
    if (!task) return;

    const own = subtree(tree, task.id!);
    const moved = reorderItems(rows, from, to).filter((r) => r.task.id === task.id || !own.has(r.task.id!));
    const index = moved.findIndex((r) => r.task.id === task.id);
    const place = landing(moved, index, row.depth, sideways, INDENT);

    const parent = task.related_tasks?.parenttask?.[0]?.id ?? null;
    const before = rows.filter((r) => r.task.id === task.id || !own.has(r.task.id!)).findIndex((r) => r.task.id === task.id);
    if (place.parent === parent && index === before) return;

    // A task dropped into a shut parent would vanish from view: the parent opens.
    if (place.parent !== null) setCollapsed((current) => new Set([...current].filter((id) => id !== place.parent)));
    onMove({ task, parent: place.parent, place: reorder, prev: place.prev, next: place.next });
  }, [dragging, dx]);

  // The library calls this when a task has moved to another row; a drop on its own row is told by onDragEnd.
  const onReorder = useCallback(({ from, to }: ReorderableListReorderEvent) => drop(from, to), [drop]);
  const onDragEnd = useCallback(
    ({ from, to }: { from: number; to: number }) => {
      'worklet';
      if (from === to) runOnJS(drop)(from, to);
    },
    [drop],
  );

  const toggleOpen = useCallback((id: number) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  if (!tasks.length) return <AdwStatusPage icon='list-todo' title='Nothing here' description='No tasks match this view.' compact />;

  return (
    <AdwPreferencesGroup title={title}>
      <ReorderableList
        data={rows}
        keyExtractor={(row) => String(row.task.id)}
        onReorder={onReorder}
        onDragEnd={onDragEnd}
        scrollEnabled={false}
        cellAnimations={{ opacity: 1 }}
        renderItem={({ item, index }) => (
          <TaskItem
            row={item}
            index={index}
            collapsed={collapsed}
            dragging={dragging}
            dx={dx}
            onToggleOpen={toggleOpen}
            onToggle={onToggle}
            onPin={onPin}
            onSelect={onSelect}
            actions={actions}
          />
        )}
      />
    </AdwPreferencesGroup>
  );
}

interface TaskItemProps {
  row: Row;
  index: number;
  collapsed: Set<number>;
  dragging: SharedValue<number>;
  dx: SharedValue<number>;
  onToggleOpen: (id: number) => void;
  onToggle: (task: Task) => void;
  onPin: (task: Task) => void;
  onSelect?: (task: Task) => void;
  actions?: TaskRowActions;
}

const TaskItem = memo(function TaskItem({ row, index, collapsed, dragging, dx, onToggleOpen, onToggle, onPin, onSelect, actions }: TaskItemProps) {
  const drag = useReorderableDrag();
  const id = row.task.id!;

  // The handle takes the drag from the list, and gives how far sideways it has gone.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(3)
        .onStart(() => {
          'worklet';
          dragging.value = id;
          dx.value = 0;
          drag();
        })
        .onUpdate((event) => {
          'worklet';
          dx.value = event.translationX;
        }),
    [id, drag, dragging, dx],
  );

  // While it is held the row takes the depth it would drop at, a whole indent at a time.
  const style = useAnimatedStyle(() => {
    const held = dragging.value === id;
    const sideways = held ? Math.round(dx.value / INDENT) * INDENT : 0;
    return { marginStart: withTiming(Math.max(0, row.depth * INDENT + sideways), { duration: 90 }) };
  }, [id, row.depth]);

  return (
    <Animated.View className='flex-row items-center' style={style}>
      <GestureDetector gesture={pan}>
        <View
          accessibilityLabel='Drag to reorder or nest'
          className='items-center justify-center self-stretch px-2'
          style={{ cursor: 'grab', touchAction: 'none', userSelect: 'none', opacity: 0.55 } as object}
        >
          <GtkImage name='grip-vertical' size={16} />
        </View>
      </GestureDetector>
      <View className='flex-1'>
        <TaskRow
          task={row.task}
          open={!collapsed.has(id)}
          onOpen={() => onToggleOpen(id)}
          onToggle={() => onToggle(row.task)}
          onPin={() => onPin(row.task)}
          onSelect={onSelect ? () => onSelect(row.task) : undefined}
          actions={actions}
        />
      </View>
    </Animated.View>
  );
});
