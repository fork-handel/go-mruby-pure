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

export type Row = { task: Node; depth: number };

/** The tree as the rows shown, a collapsed task's children left out. */
export function flatten(nodes: Node[], collapsed: Set<number>, depth = 0): Row[] {
  return nodes.flatMap((task) => [{ task, depth }, ...(collapsed.has(task.id) ? [] : flatten(task.subtasks, collapsed, depth + 1))]);
}
