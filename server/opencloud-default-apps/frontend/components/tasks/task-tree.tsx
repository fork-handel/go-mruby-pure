"use client"

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Modifier,
} from "@dnd-kit/core"
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { router, usePage } from "@inertiajs/react"
import { useMemo, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"

import { getProjection, removeChildrenOf, type FlatItem } from "./tree"
import type { Node } from "./task-view"

const INDENT = 28

// Measured on every frame: the rows move as the list reorders, so a stale rect
// aims the drop at where a row used to be.
const MEASURING = { droppable: { strategy: MeasuringStrategy.Always } }

export type Row = { task: Node; depth: number; parentId: string | null }

export function flatten(tasks: Node[], depth = 0, parentId: string | null = null): Row[] {
  return tasks.flatMap((task) => [
    { task, depth, parentId },
    ...flatten(task.subtasks, depth + 1, String(task.id)),
  ])
}

function SortableRow({
  id,
  depth,
  children,
}: {
  id: string
  depth: number
  children: ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        // The row's own indentation IS the feedback: while it is dragged this
        // is the PROJECTED depth, so pulling sideways shows it becoming a
        // subtask before the drop happens.
        paddingInlineStart: depth * INDENT,
      }}
      className={isDragging ? "relative z-10 list-none opacity-50" : "list-none"}
      {...attributes}
      {...listeners}
    >
      {children}
    </li>
  )
}

// The clone rides a little above the pointer so it does not sit on the row it
// is about to displace.
const adjustTranslate: Modifier = ({ transform }) => ({ ...transform, y: transform.y - 12 })

export function TaskTree({
  tasks,
  viewId,
  collapsed,
  onReveal,
  renderRow,
}: {
  tasks: Node[]
  viewId: number
  collapsed: Set<number>
  onReveal: (id: number) => void
  renderRow: (row: Row, dragging: boolean) => ReactNode
}) {
  const { base } = usePage<{ base: string }>().props
  const [activeId, setActiveId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const [offsetLeft, setOffsetLeft] = useState(0)

  // Every row, then the ones that cannot be aimed at: a collapsed row's
  // children, and for the length of a drag the dragged row's own subtree.
  const rows = useMemo(() => {
    const all = flatten(tasks)
    const byId = new Map(all.map((row) => [String(row.task.id), row]))

    const flat: FlatItem[] = all.map((row, index) => ({
      id: String(row.task.id),
      parentId: row.parentId,
      depth: row.depth,
      index,
      childCount: row.task.subtasks.length,
    }))

    const shut = all
      .filter((row) => collapsed.has(row.task.id))
      .map((row) => String(row.task.id))

    const visible = removeChildrenOf(flat, activeId ? [activeId, ...shut] : shut)

    return visible.map((item) => ({ item, row: byId.get(item.id)! }))
  }, [tasks, collapsed, activeId])

  const items = useMemo(() => rows.map(({ item }) => item), [rows])
  const ids = useMemo(() => items.map((item) => item.id), [items])

  const projected =
    activeId && overId ? getProjection(items, activeId, overId, offsetLeft, INDENT) : null

  const active = rows.find(({ item }) => item.id === activeId)

  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor))

  function reset() {
    setActiveId(null)
    setOverId(null)
    setOffsetLeft(0)
    document.body.style.setProperty("cursor", "")
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      measuring={MEASURING}
      onDragStart={({ active }: DragStartEvent) => {
        setActiveId(String(active.id))
        setOverId(String(active.id))
        document.body.style.setProperty("cursor", "grabbing")
      }}
      onDragMove={({ delta }: DragMoveEvent) => setOffsetLeft(delta.x)}
      onDragOver={({ over }: DragOverEvent) => setOverId(over ? String(over.id) : null)}
      onDragCancel={reset}
      onDragEnd={({ active, over }: DragEndEvent) => {
        const target = projected
        const from = items.find((item) => item.id === String(active.id))
        reset()
        if (!over || !target || !from) return

        // Where it lands: the sibling it follows under its new parent, and the
        // one after that. The server turns those into a position.
        const moved = arrayMoveLocal(items, String(active.id), String(over.id))
        const at = moved.findIndex((item) => item.id === String(active.id))

        let after: string | null = null
        for (let i = at - 1; i >= 0; i -= 1) {
          if (moved[i]!.depth === target.depth) {
            after = moved[i]!.id
            break
          }
          if (moved[i]!.depth < target.depth) break
        }
        const next = moved.slice(at + 1).find((item) => item.depth === target.depth)

        if (from.parentId === target.parentId && after === null && !next) return

        // A shut parent swallows the row it just received, which reads as the
        // task having been lost. Both reference implementations open the
        // destination on drop for exactly this reason.
        if (target.parentId) onReveal(Number(target.parentId))

        router.post(
          `${base}/items/order`,
          {
            view: String(viewId),
            id: String(active.id),
            parent: target.parentId ?? "",
            from: from.parentId ?? "",
            after: after ?? "",
            before: next?.id ?? "",
          },
          { preserveScroll: true },
        )
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="flex list-none flex-col gap-1.5 p-0">
          {rows.map(({ item, row }) => (
            <SortableRow
              key={item.id}
              id={item.id}
              depth={item.id === activeId && projected ? projected.depth : item.depth}
            >
              {renderRow(row, item.id === activeId)}
            </SortableRow>
          ))}
        </ul>

        {createPortal(
          <DragOverlay modifiers={[adjustTranslate]}>
            {active ? <div className="w-full">{renderRow(active.row, true)}</div> : null}
          </DragOverlay>,
          document.body,
        )}
      </SortableContext>
    </DndContext>
  )
}

function arrayMoveLocal(items: FlatItem[], activeId: string, overId: string) {
  const from = items.findIndex((item) => item.id === activeId)
  const to = items.findIndex((item) => item.id === overId)
  const copy = [...items]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved!)
  return copy
}
