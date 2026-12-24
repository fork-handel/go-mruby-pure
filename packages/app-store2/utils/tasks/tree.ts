import type {Task} from '@/client/tasks/api';

/** A task with its children hung off it. The api has no such field: the nesting is read out of related_tasks. */
export type Node = Task & {subtasks: Node[]};

export function nest(tasks: Task[]): Node[] {
    const byId = new Map<number, Node>(tasks.map((task) => [task.id!, {...task, subtasks: []}]));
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
export type Move = {
    task: Task;
    oldParent: number | null;
    parent: number | null;
    place: boolean;
    prev?: number;
    next?: number;
};

/** Planify's sparse sibling positions: insert midway, or leave a 1000-unit edge gap. */
export function positionForMove(move: Move): number | undefined {
    if (!move.place) return undefined;
    if (move.prev !== undefined && move.next !== undefined) {
        return (move.prev + move.next) / 2;
    }
    if (move.prev !== undefined) return move.prev + 1000;
    if (move.next !== undefined) return move.next - 1000;
    return 1000;
}

/** Planify's three task targets: on a row, above a row, or at the end of a list. */
export type TaskDropTarget =
    | {kind: 'subtask'; taskId: number}
    | {kind: 'before'; taskId: number}
    | {kind: 'end'; parentId: number | null};

/** Resolve a task drop against the tree, never against a reordered flat row index. */
export function resolveTaskDrop(
    nodes: Node[],
    draggedId: number,
    target: TaskDropTarget,
    canReorder: boolean,
): Move | null {
    const find = (items: Node[]): Node | undefined => {
        for (const item of items) {
            if (item.id === draggedId) return item;
            const descendant = find(item.subtasks);
            if (descendant) return descendant;
        }
    };
    const dragged = find(nodes);
    if (!dragged) return null;

    const byId = (items: Node[], id: number): Node | undefined => {
        for (const item of items) {
            if (item.id === id) return item;
            const descendant = byId(item.subtasks, id);
            if (descendant) return descendant;
        }
    };
    const own = subtree(nodes, draggedId);
    const oldParent = dragged.related_tasks?.parenttask?.[0]?.id ?? null;
    let parent: number | null;
    let siblings: Node[];
    let insertion: number;

    if (target.kind === 'subtask') {
        if (own.has(target.taskId)) return null;
        const targetNode = byId(nodes, target.taskId);
        if (!targetNode) return null;
        parent = target.taskId;
        siblings = targetNode.subtasks.filter((item) => item.id !== draggedId);
        insertion = siblings.length;
    } else {
        if (target.kind === 'before') {
            if (!canReorder) return null;
            if (own.has(target.taskId)) return null;
            const targetNode = byId(nodes, target.taskId);
            if (!targetNode) return null;
            parent = targetNode.related_tasks?.parenttask?.[0]?.id ?? null;
            const parentNode = parent === null ? undefined : byId(nodes, parent);
            siblings = (parentNode?.subtasks ?? nodes).filter((item) => item.id !== draggedId);
            insertion = siblings.findIndex((item) => item.id === target.taskId);
            if (insertion < 0) return null;
        } else {
            if (target.parentId !== null && own.has(target.parentId)) return null;
            parent = target.parentId;
            const parentNode = parent === null ? undefined : byId(nodes, parent);
            if (parent !== null && !parentNode) return null;
            siblings = (parentNode?.subtasks ?? nodes).filter((item) => item.id !== draggedId);
            insertion = siblings.length;
        }
    }

    const oldSiblings = oldParent === null ? nodes : (byId(nodes, oldParent)?.subtasks ?? []);
    const oldInsertion = oldSiblings.findIndex((item) => item.id === draggedId);
    if (parent === oldParent && (target.kind === 'subtask' || insertion === oldInsertion)) return null;

    return {
        task: dragged,
        oldParent,
        parent,
        place: canReorder,
        prev: siblings[insertion - 1]?.position,
        next: siblings[insertion]?.position,
    };
}

export type Row = {task: Node; depth: number; parentId: number | null};

/** The tree as the rows shown, a collapsed task's children left out. */
export function flatten(nodes: Node[], collapsed: Set<number>, depth = 0, parentId: number | null = null): Row[] {
    return nodes.flatMap((task) => [
        {task, depth, parentId},
        ...(collapsed.has(task.id!) ? [] : flatten(task.subtasks, collapsed, depth + 1, task.id!)),
    ]);
}

/** The task and every task under it. */
export function subtree(nodes: Node[], id: number): Set<number> {
    const ids = new Set<number>();
    const collect = (node: Node) => {
        ids.add(node.id!);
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

/** Where a drop lands: the task's new parent, and the positions of the siblings it lands between. */
export type Landing = {
    depth: number;
    parent: number | null;
    prev?: number;
    next?: number;
};

/**
 * `moved` is the flat list as it is after the drop, without the dragged task's own subtasks (they go with it), and
 * `index` is where the task is in it. How far sideways it was dragged, in whole indents, is its depth, clamped to what
 * its new place can hold: between the depth of the row after it and one deeper than the row before it.
 */
export function landing(moved: Row[], index: number, fromDepth: number, dx: number, indent: number): Landing {
    const before = moved[index - 1];
    const after = moved[index + 1];
    const projected = fromDepth + Math.round(dx / indent);
    const max = before ? before.depth + 1 : 0;
    const min = after ? after.depth : 0;
    const depth = projected >= max ? max : projected < min ? min : projected;

    let parent: number | null = null;
    if (depth > 0 && before) {
        if (depth === before.depth) parent = before.parentId;
        else if (depth > before.depth) parent = before.task.id!;
        else {
            parent =
                moved
                    .slice(0, index)
                    .reverse()
                    .find((row) => row.depth === depth)?.parentId ?? null;
        }
    }

    // The siblings it lands between: the nearest rows of its own depth, up and down, before the list leaves its parent.
    const sibling = (step: 1 | -1) => {
        for (let i = index + step; i >= 0 && i < moved.length; i += step) {
            if (moved[i].depth === depth) return moved[i].task.position;
            if (moved[i].depth < depth) return undefined;
        }
    };

    return {depth, parent, prev: sibling(-1), next: sibling(1)};
}
