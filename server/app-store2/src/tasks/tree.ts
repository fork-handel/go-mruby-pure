import type { Task } from './api';

/** A task with its children hung off it. The api has no such field: the nesting is read out of related_tasks. */
export type Node = Task & { subtasks: Node[] };

export function nest(tasks: Task[]): Node[] {
  const byId = new Map<number, Node>(tasks.map((task) => [task.id, { ...task, subtasks: [] }]));
  const roots: Node[] = [];

  for (const task of byId.values()) {
    const parentId = task.related_tasks?.parenttask?.[0]?.id;
    const parent = parentId === undefined ? undefined : byId.get(parentId);
    if (parent) parent.subtasks.push(task);
    else roots.push(task);
  }

  return roots;
}

/** A drop: the task, the task it now belongs to (none: the top level) and, when the list is in its own order (`place`), the positions of the neighbours it goes between (`next` none: the end). */
export type Move = { task: Task; parent: number | null; place: boolean; prev?: number; next?: number };

export type Row = { task: Node; depth: number; parentId: number | null };

/** The tree as the rows shown, a collapsed task's children left out. */
export function flatten(nodes: Node[], collapsed: Set<number>, depth = 0, parentId: number | null = null): Row[] {
  return nodes.flatMap((task) => [
    { task, depth, parentId },
    ...(collapsed.has(task.id) ? [] : flatten(task.subtasks, collapsed, depth + 1, task.id)),
  ]);
}

/** The task and every task under it. */
export function subtree(nodes: Node[], id: number): Set<number> {
  const ids = new Set<number>();
  const collect = (node: Node) => {
    ids.add(node.id);
    node.subtasks.forEach(collect);
  };
  const find = (list: Node[]): Node | undefined => {
    for (const node of list) {
      const found = node.id === id ? node : find(node.subtasks);
      if (found) return found;
    }
  };
  const root = find(nodes);
  if (root) collect(root);
  return ids;
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** Where a drag lands: the rows with the task moved, and the depth, parent and neighbours' positions it lands with. */
export type Projection = { rows: Row[]; index: number; depth: number; parent: number | null; prev?: number; next?: number };

/**
 * A drag moves the task down or up to the row its centre is over (rows are not all one height: a subtitle makes one
 * taller), and sideways by whole indents; how far sideways is clamped to what its new place can hold, between the depth
 * of the row after it and one deeper than the row before it. `rows` has the dragged task's own subtasks out.
 */
export function project(rows: Row[], height: (id: number) => number, active: number, dx: number, dy: number, indent: number): Projection | null {
  const from = rows.findIndex((row) => row.task.id === active);
  if (from < 0) return null;

  const tops: number[] = [];
  rows.reduce((top, row, i) => ((tops[i] = top), top + height(row.task.id)), 0);
  const centre = tops[from] + height(active) / 2 + dy;
  const found = rows.findIndex((row, i) => centre < tops[i] + height(row.task.id));
  const index = found < 0 ? rows.length - 1 : found;

  const moved = [...rows];
  moved.splice(index, 0, moved.splice(from, 1)[0]);
  const before = moved[index - 1];
  const after = moved[index + 1];

  const projected = rows[from].depth + Math.round(dx / indent);
  const max = before ? before.depth + 1 : 0;
  const min = after ? after.depth : 0;
  const depth = projected >= max ? max : projected < min ? min : projected;

  let parent: number | null = null;
  if (depth > 0 && before) {
    if (depth === before.depth) parent = before.parentId;
    else if (depth > before.depth) parent = before.task.id;
    else parent = moved.slice(0, index).reverse().find((row) => row.depth === depth)?.parentId ?? null;
  }

  // The siblings it lands between: the nearest rows of its own depth, up and down, before the list leaves its parent.
  const sibling = (step: 1 | -1) => {
    for (let i = index + step; i >= 0 && i < moved.length; i += step) {
      if (moved[i].depth === depth) return moved[i].task.position;
      if (moved[i].depth < depth) return undefined;
    }
  };

  return { rows: moved, index, depth, parent, prev: sibling(-1), next: sibling(1) };
}
