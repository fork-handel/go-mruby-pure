import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import GtkButton from '@plaatfm/ui/GtkButton';

import AnimatedCheckbox from './AnimatedCheckbox';
import GtkImage from '@plaatfm/ui/GtkImage';
import { Pressable } from 'react-native';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import type { Node } from '@/utils/tasks/tree';
import { dueOf } from '@/utils/tasks/views';

const PRIORITY = { 3: 'High', 4: 'Urgent', 5: 'DO NOW' } as const;

/** "Today", "Tomorrow" or a short date, the way Planify's due box reads. */
function dueLabel(value: string) {
  const due = new Date(value);
  const now = new Date();
  const days = Math.round(
    (Date.UTC(due.getFullYear(), due.getMonth(), due.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000,
  );
  if (days === 0) return { text: 'Today', overdue: false };
  if (days === 1) return { text: 'Tomorrow', overdue: false };
  if (days === -1) return { text: 'Yesterday', overdue: true };
  return { text: due.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), overdue: days < 0 };
}

// Vikunja stores the description as HTML; a row shows a line of it, so the markup is dropped.
const plain = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

interface TaskRowProps {
  task: Node;
  open: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onPin: () => void;
}

export function TaskRow({ task, open, onOpen, onToggle, onPin }: TaskRowProps) {
  const dueAt = dueOf(task);
  const due = dueAt ? dueLabel(dueAt) : null;
  const priority = PRIORITY[task.priority as keyof typeof PRIORITY];
  const children = task.subtasks;
  const details = [
    priority,
    ...(task.labels ?? []).map((label) => label.title),
    children.length ? `${children.filter((c) => c.done).length}/${children.length} subtasks` : '',
    plain(task.description ?? ''),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <AdwActionRow
      title={<DoneTitle title={task.title ?? ''} done={task.done ?? false} />}
      subtitle={details || undefined}
      prefix={
        <View className='flex-row items-center gap-2'>
          {children.length ? (
            <GtkButton variant='flat' accessibilityLabel={open ? 'Collapse subtasks' : 'Expand subtasks'} onPress={onOpen}>
              <GtkImage name={open ? 'chevron-down' : 'chevron-right'} size={16} />
            </GtkButton>
          ) : null}
          <Pressable accessibilityRole='checkbox' accessibilityState={{ checked: task.done }} accessibilityLabel={`${task.done ? 'Reopen' : 'Complete'} ${task.title}`} onPress={onToggle} hitSlop={8} style={{ width: 26, height: 26 }}>
            <AnimatedCheckbox checked={task.done} highlightColor='#78aeed' checkmarkColor='#ffffff' boxOutlineColor='rgba(255,255,255,0.4)' />
          </Pressable>
        </View>
      }
      suffix={
        <View className='flex-row items-center gap-2'>
          {due ? <GtkLabel color={due.overdue ? 'error' : undefined} dimmed={!due.overdue}>{due.text}</GtkLabel> : null}
          <GtkButton variant='flat' accessibilityLabel={`${task.is_favorite ? 'Unpin' : 'Pin'} ${task.title}`} onPress={onPin}>
            <GtkImage name='pin' size={16} className={task.is_favorite ? 'text-accent-color' : undefined} />
          </GtkButton>
        </View>
      }
    />
  );
}

/** The title of a task: when it is completed a line is drawn through it, left to right, and it fades. */
function DoneTitle({ title, done }: { title: string; done: boolean }) {
  const progress = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(done ? 1 : 0, { duration: done ? 280 : 140 });
  }, [done, progress]);

  const text = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0, 1], [1, 0.5]) }));
  const line = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <Animated.View style={[{ alignSelf: 'flex-start', justifyContent: 'center' }, text]}>
      <GtkLabel>{title}</GtkLabel>
      <Animated.View pointerEvents='none' style={[{ position: 'absolute', left: 0, height: 1.5, borderRadius: 1, backgroundColor: 'currentColor' }, line]} />
    </Animated.View>
  );
}
