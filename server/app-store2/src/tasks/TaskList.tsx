import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Subject, debounceTime, distinctUntilChanged, filter, map } from 'rxjs';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkImage from '@plaatfm/ui/GtkImage';

import type { Task } from './api';
import { TaskRow } from './TaskRow';
import { flatten, nest, project, subtree, type Move, type Projection } from './tree';

const INDENT = 28;
const ROW_HEIGHT = 56;
/** A parent that a task has been held over this long opens. */
const OPEN_AFTER_MS = 600;

interface TaskListProps {
  title: string;
  tasks: Task[];
  /** Whether the list is in its own order, so a drop is also a position. Making a task a subtask, or a top-level one again, works anywhere. */
  reorder: boolean;
  onToggle: (task: Task) => void;
  onPin: (task: Task) => void;
  onMove: (move: Move) => void;
}

type Pan = { id: number; dx: number; dy: number };

/**
 * A view's tasks as a tree. A task is dragged by its handle: the pan goes through a stream that works out where it would
 * land (row, depth, parent), the list shows the task in that place, and the drop is read from the same projection.
 */
export function TaskList({ title, tasks, reorder, onToggle, onPin, onMove }: TaskListProps) {
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [active, setActive] = useState<number | null>(null);
  const [projection, setProjection] = useState<Projection | null>(null);

  const tree = useMemo(() => nest(tasks), [tasks]);
  const rows = useMemo(() => flatten(tree, collapsed), [tree, collapsed]);

  // What the stream and the gesture read, as of the latest render: they are made once and must not close over an old list.
  const latest = useRef({ rows, tree, collapsed, reorder, tasks, active, onMove });
  latest.current = { rows, tree, collapsed, reorder, tasks, active, onMove };
  const heights = useRef(new Map<number, number>());
  const landing = useRef<Projection | null>(null);
  const grabbedAt = useRef({ x: 0 });

  const pan$ = useRef(new Subject<Pan>()).current;
  const hover$ = useRef(new Subject<number | null>()).current;

  // The ghost: the dragged row, following the pointer on the UI thread.
  const ghostTop = useSharedValue(0);
  const ghostY = useSharedValue(0);
  const ghostX = useSharedValue(0);
  const lifted = useSharedValue(0);
  const ghostStyle = useAnimatedStyle(() => ({
    opacity: lifted.value,
    transform: [{ translateX: ghostX.value }, { translateY: ghostTop.value + ghostY.value }, { scale: withSpring(1 + lifted.value * 0.02) }],
  }));

  const heightOf = useCallback((id: number) => heights.current.get(id) ?? ROW_HEIGHT, []);

  useEffect(() => {
    // Where the pan would drop the task, each time it changes row, depth or parent.
    const landed = pan$
      .pipe(
        map(({ id, dx, dy }) => {
          const { rows, tree, reorder } = latest.current;
          // A task's own subtasks go with it, so they are not places it can land.
          const own = subtree(tree, id);
          own.delete(id);
          return project(rows.filter((row) => !own.has(row.task.id)), heightOf, id, dx, reorder ? dy : 0, INDENT);
        }),
        distinctUntilChanged((a, b) => a?.index === b?.index && a?.depth === b?.depth && a?.parent === b?.parent),
      )
      .subscribe((next) => {
        landing.current = next;
        setProjection(next);
        // Held over a parent that is shut: it will open.
        hover$.next(next?.parent != null && latest.current.collapsed.has(next.parent) ? next.parent : null);
      });

    const opened = hover$
      .pipe(
        distinctUntilChanged(),
        debounceTime(OPEN_AFTER_MS),
        filter((id): id is number => id !== null),
      )
      .subscribe((id) => setCollapsed((current) => new Set([...current].filter((open) => open !== id))));

    return () => {
      landed.unsubscribe();
      opened.unsubscribe();
    };
  }, [pan$, hover$, heightOf]);

  const start = useCallback(
    (id: number) => {
      const { rows } = latest.current;
      let top = 0;
      for (const row of rows) {
        if (row.task.id === id) break;
        top += heightOf(row.task.id);
      }
      latest.current.active = id;
      landing.current = null;
      grabbedAt.current.x = (rows.find((row) => row.task.id === id)?.depth ?? 0) * INDENT;
      ghostTop.value = top;
      ghostY.value = 0;
      ghostX.value = grabbedAt.current.x;
      lifted.value = 1;
      setActive(id);
    },
    [heightOf, ghostTop, ghostY, ghostX, lifted],
  );

  const move = useCallback(
    (id: number, dx: number, dy: number) => {
      ghostY.value = dy;
      ghostX.value = grabbedAt.current.x + dx;
      pan$.next({ id, dx, dy });
    },
    [pan$, ghostX, ghostY],
  );

  const finish = useCallback(() => {
    latest.current.active = null;
    lifted.value = 0;
    hover$.next(null);
    setActive(null);
    setProjection(null);
  }, [hover$, lifted]);

  const drop = useCallback(() => {
    const { tasks, rows, reorder, active, onMove } = latest.current;
    const task = tasks.find((t) => t.id === active);
    const landed = landing.current;
    finish();
    if (!task || !landed) return;
    const from = task.related_tasks?.parenttask?.[0]?.id ?? null;
    if (landed.parent === from && landed.index === rows.findIndex((row) => row.task.id === task.id)) return;
    // A task dropped into a shut parent would vanish from view: the parent opens.
    if (landed.parent !== null) setCollapsed((current) => new Set([...current].filter((id) => id !== landed.parent)));
    onMove({ task, parent: landed.parent, place: reorder, prev: landed.prev, next: landed.next });
  }, [finish]);

  if (!tasks.length) return <AdwStatusPage icon='list-todo' title='Nothing here' description='No tasks match this view.' compact />;

  // While a task is dragged the list is shown with it in its new place, at its new depth.
  const shown = projection && active !== null ? projection.rows.map((row) => (row.task.id === active ? { ...row, depth: projection.depth } : row)) : rows;
  const ghost = rows.find((row) => row.task.id === active);

  return (
    <AdwPreferencesGroup title={title}>
      <View>
        {shown.map(({ task, depth }) => (
          <View
            key={task.id}
            className='flex-row items-center'
            style={{ marginStart: depth * INDENT, opacity: task.id === active ? 0.25 : 1 }}
            onLayout={(event) => heights.current.set(task.id, event.nativeEvent.layout.height)}
          >
            <Handle id={task.id} onStart={start} onMove={move} onEnd={drop} onCancel={finish} />
            <View className='flex-1'>
              <TaskRow
                task={task}
                open={!collapsed.has(task.id)}
                onOpen={() =>
                  setCollapsed((current) => {
                    const next = new Set(current);
                    if (!next.delete(task.id)) next.add(task.id);
                    return next;
                  })
                }
                onToggle={() => onToggle(task)}
                onPin={() => onPin(task)}
              />
            </View>
          </View>
        ))}

        {ghost ? (
          <Animated.View pointerEvents='none' className='absolute left-0 right-0 top-0 rounded-lg bg-window-bg-color shadow-lg' style={ghostStyle}>
            <TaskRow task={ghost.task} open={false} onOpen={() => {}} onToggle={() => {}} onPin={() => {}} />
          </Animated.View>
        ) : null}
      </View>
    </AdwPreferencesGroup>
  );
}

interface HandleProps {
  id: number;
  onStart: (id: number) => void;
  onMove: (id: number, dx: number, dy: number) => void;
  onEnd: () => void;
  onCancel: () => void;
}

/** The grip a task is dragged by. On the handle alone, so that the checkbox and buttons stay taps and the page still scrolls. */
function Handle({ id, onStart, onMove, onEnd, onCancel }: HandleProps) {
  const pan = Gesture.Pan()
    .runOnJS(true)
    .minDistance(4)
    .onStart(() => onStart(id))
    .onUpdate((event) => onMove(id, event.translationX, event.translationY))
    .onEnd(onEnd)
    .onFinalize((_event, success) => {
      if (!success) onCancel();
    });

  return (
    <GestureDetector gesture={pan}>
      <View className='cursor-grab px-1 py-3' accessibilityLabel='Drag to reorder or nest'>
        <GtkImage name='grip-vertical' size={16} />
      </View>
    </GestureDetector>
  );
}
