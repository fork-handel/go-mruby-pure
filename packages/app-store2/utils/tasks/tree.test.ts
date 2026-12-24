import { nest, positionForMove, resolveTaskDrop } from "./tree";
import type { Task } from "../../client/tasks/api";

const task = (id: number, position: number, parent?: number): Task => ({
  id,
  title: String(id),
  position,
  related_tasks: parent === undefined
    ? undefined
    : { parenttask: [{ id: parent }] },
});

const nodes = nest([
  task(1, 1000),
  task(2, 2000, 1),
  task(3, 3000, 2),
  task(4, 4000),
  task(5, 5000),
]);

Deno.test("task drag moves a whole subtree onto a row", () => {
  const move = resolveTaskDrop(nodes, 2, { kind: "subtask", taskId: 4 }, false);
  if (!move || move.oldParent !== 1 || move.parent !== 4 || move.place) {
    throw new Error("nested move was not resolved");
  }
  if (
    resolveTaskDrop(nodes, 2, { kind: "subtask", taskId: 3 }, false) !== null
  ) throw new Error("descendant accepted as parent");
});

Deno.test("task drag uses the separate insertion target only for manual order", () => {
  const target = { kind: "before" as const, taskId: 5 };
  if (resolveTaskDrop(nodes, 4, target, false) !== null) {
    throw new Error("reorder allowed in sorted view");
  }
  const move = resolveTaskDrop(nodes, 1, target, true);
  if (
    !move || move.parent !== null || move.prev !== 4000 || move.next !== 5000
  ) throw new Error("sibling insertion incorrect");
  if (positionForMove(move) !== 4500) {
    throw new Error("midpoint position incorrect");
  }
});

Deno.test("task drag can move a subtask back to the root end", () => {
  const move = resolveTaskDrop(
    nodes,
    2,
    { kind: "end", parentId: null },
    false,
  );
  if (!move || move.parent !== null || move.oldParent !== 1) {
    throw new Error("root drop incorrect");
  }
  if (resolveTaskDrop(nodes, 2, { kind: "end", parentId: 3 }, true) !== null) {
    throw new Error("descendant end accepted");
  }
});
