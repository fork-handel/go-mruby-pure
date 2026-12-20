// Ported from dnd-kit's own Tree example, which is the reference implementation
// for a nested sortable on this library:
// stories/3 - Examples/Tree/utilities.ts in clauderic/dnd-kit.
// Live: https://main--5fc05e08a4a65d0021ae0bf2.chromatic.com/?path=/story/react-sortable-tree--example
//
// There is no separate "drop inside" gesture. Depth comes from how far the drag
// has travelled horizontally, clamped to what the slot can hold, and the row
// being dragged is rendered AT that depth -- its own indentation is the
// feedback that says whether it is becoming a child or a sibling.

import { arrayMove } from "@dnd-kit/sortable"

import type { Node, Task } from "./task-view"

// The tree, to whatever depth it goes. Every fetched task carries its own
// relations, so the structure is read from related_tasks.parenttask rather than
// from the one-level `subtask` stubs. A task whose parent is not in the set --
// a subtask of a completed task, in a view that only asked for open ones -- is
// a root here rather than nowhere.
export function nest(tasks: Task[]): Node[] {
  const byId = new Map<number, Node>(tasks.map((task) => [task.id, { ...task, subtasks: [] }]))
  const roots: Node[] = []

  for (const task of byId.values()) {
    const parentId = task.related_tasks?.parenttask?.[0]?.id
    const parent = parentId === undefined ? undefined : byId.get(parentId)

    if (parent) parent.subtasks.push(task)
    else roots.push(task)
  }

  return roots
}

export interface FlatItem {
  id: string
  parentId: string | null
  depth: number
  index: number
  childCount: number
}

function getDragDepth(offset: number, indentationWidth: number) {
  return Math.round(offset / indentationWidth)
}

function getMaxDepth({ previousItem }: { previousItem?: FlatItem }) {
  return previousItem ? previousItem.depth + 1 : 0
}

function getMinDepth({ nextItem }: { nextItem?: FlatItem }) {
  return nextItem ? nextItem.depth : 0
}

export function getProjection(
  items: FlatItem[],
  activeId: string,
  overId: string,
  dragOffset: number,
  indentationWidth: number,
) {
  const overItemIndex = items.findIndex(({ id }) => id === overId)
  const activeItemIndex = items.findIndex(({ id }) => id === activeId)
  const activeItem = items[activeItemIndex]
  if (!activeItem) return null

  const newItems = arrayMove(items, activeItemIndex, overItemIndex)
  const previousItem = newItems[overItemIndex - 1]
  const nextItem = newItems[overItemIndex + 1]
  const dragDepth = getDragDepth(dragOffset, indentationWidth)
  const projectedDepth = activeItem.depth + dragDepth
  const maxDepth = getMaxDepth({ previousItem })
  const minDepth = getMinDepth({ nextItem })

  let depth = projectedDepth
  if (projectedDepth >= maxDepth) depth = maxDepth
  else if (projectedDepth < minDepth) depth = minDepth

  return { depth, maxDepth, minDepth, parentId: getParentId() }

  function getParentId() {
    if (depth === 0 || !previousItem) return null
    if (depth === previousItem.depth) return previousItem.parentId
    if (depth > previousItem.depth) return previousItem.id

    const newParent = newItems
      .slice(0, overItemIndex)
      .reverse()
      .find((item) => item.depth === depth)?.parentId

    return newParent ?? null
  }
}

// The dragged row's own children come out of the list for the length of the
// drag, along with any collapsed row's children. A row cannot land inside its
// own subtree if that subtree is not there to land in.
export function removeChildrenOf(items: FlatItem[], ids: string[]) {
  const exclude = [...ids]

  return items.filter((item) => {
    if (item.parentId && exclude.includes(item.parentId)) {
      if (item.childCount > 0) exclude.push(item.id)
      return false
    }
    return true
  })
}
