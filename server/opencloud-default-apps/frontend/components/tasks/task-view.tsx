import { Head, Link, router, usePage } from "@inertiajs/react"
import { CalendarDays, ChevronRight, ListTodo, Pin } from "lucide-react"
import { useState, type ReactNode } from "react"

import { TaskTree, type Row } from "./task-tree"
import { nest } from "./tree"

import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { cn } from "@/lib/utils"

export type Label = { id: number; title: string; hex_color: string }

// Vikunja's own task, exactly as the api hands it back.
export type Task = {
  id: number
  title: string
  done: boolean
  identifier: string
  description: string
  due_date: string
  priority: number
  is_favorite: boolean
  percent_done: number
  labels: Label[] | null
  project_id: number
  related_tasks: { parenttask?: { id: number }[] } | null
}

// A task with its children hung off it. The api has no such field -- nest()
// reads the tree out of related_tasks, because the nesting is this app's shape.
export type Node = Task & { subtasks: Node[] }

// Go's zero time is how vikunja spells an unset date, not a date in year 1.
const UNSET_DATE = "0001-01-01T00:00:00Z"

const PRIORITY_NAME: Record<number, string> = {
  1: "Low",
  2: "Medium",
  3: "High",
  4: "Urgent",
  5: "DO NOW",
}

function dueOf(task: Task) {
  return task.due_date && task.due_date !== UNSET_DATE ? task.due_date : null
}

// Vikunja stores the description as HTML. A row only shows a line of it, so the
// markup is dropped rather than rendered.
function plain(value: string) {
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()
}

const PRIORITY_TONE = {
  3: "warning",
  4: "destructive",
  5: "destructive",
} as const

// Vikunja hands back RFC3339; the row wants "today"/"tomorrow"/a short date, the
// way Planify's due box reads.
function dueLabel(value: string) {
  const due = new Date(value)
  const today = new Date()
  const days = Math.round(
    (Date.UTC(due.getFullYear(), due.getMonth(), due.getDate()) -
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
      86_400_000,
  )

  if (days === 0) return { text: "Today", overdue: false }
  if (days === 1) return { text: "Tomorrow", overdue: false }
  if (days === -1) return { text: "Yesterday", overdue: true }
  return {
    text: due.toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    overdue: days < 0,
  }
}

function patch(base: string, id: number, fields: Record<string, boolean>) {
  router.patch(`${base}/items/${id}`, fields, { preserveScroll: true })
}

function TaskRow({
  task,
  open = false,
  onToggle,
}: {
  task: Node
  open?: boolean
  onToggle?: () => void
}) {
  const { base } = usePage<{ base: string }>().props

  const dueAt = dueOf(task)
  const due = dueAt ? dueLabel(dueAt) : null
  const description = plain(task.description ?? "")
  const children = task.subtasks
  const doneChildren = children.filter((child) => child.done).length

  return (
    <div
      className={cn(
        "group flex items-start gap-3 rounded-md border px-3 py-2.5",
        task.done && "opacity-60",
      )}
    >
      {children.length > 0 ? (
        <button
          type="button"
          aria-label={open ? "Collapse subtasks" : "Expand subtasks"}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={onToggle}
          className="text-muted-foreground hover:text-foreground mt-0.5 shrink-0"
        >
          <ChevronRight className={cn("size-4 transition-transform", open && "rotate-90")} />
        </button>
      ) : (
        <span className="mt-0.5 size-4 shrink-0" />
      )}

      <Checkbox
        checked={task.done}
        onPointerDown={(event) => event.stopPropagation()}
        onCheckedChange={(checked) => patch(base, task.id, { done: checked === true })}
        className="mt-0.5 shrink-0"
        aria-label={task.done ? `Reopen ${task.title}` : `Complete ${task.title}`}
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn("text-sm", task.done && "text-muted-foreground line-through")}>
            {task.title}
          </span>

          {PRIORITY_NAME[task.priority] && task.priority >= 3 ? (
            <Badge size="sm" variant={PRIORITY_TONE[task.priority as 3 | 4 | 5] ?? "secondary"}>
              {PRIORITY_NAME[task.priority]}
            </Badge>
          ) : null}

          {(task.labels ?? []).map((label) => (
            <Badge
              key={label.id}
              size="sm"
              variant="secondary"
             
              style={label.hex_color ? { borderColor: `#${label.hex_color}` } : undefined}
            >
              {label.title}
            </Badge>
          ))}

          {children.length > 0 ? (
            <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
              <ListTodo className="size-3" />
              {doneChildren}/{children.length}
            </span>
          ) : null}
        </div>

        {description ? (
          <p className="text-muted-foreground mt-1 truncate text-xs">{description}</p>
        ) : null}
      </div>

      {due ? (
        <span
          className={cn(
            "mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs",
            due.overdue ? "text-destructive" : "text-muted-foreground",
          )}
        >
          <CalendarDays className="size-3" />
          {due.text}
        </span>
      ) : null}

      <button
        type="button"
        aria-label={task.is_favorite ? `Unpin ${task.title}` : `Pin ${task.title}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => patch(base, task.id, { favorite: !task.is_favorite })}
        className={cn(
          "mt-0.5 shrink-0 transition-opacity",
          task.is_favorite
            ? "text-primary"
            : "text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
        )}
      >
        <Pin className={cn("size-4", task.is_favorite && "fill-current")} />
      </button>
    </div>
  )
}

// The same shape the tree renders, for a filter view that has no order to
// rewrite and so is not draggable.
function flattenPlain(
  tasks: Node[],
  depth = 0,
  parentId: string | null = null,
  ancestors: number[] = [],
): (Row & { ancestors: number[] })[] {
  return tasks.flatMap((task) => [
    { task, depth, parentId, ancestors },
    ...flattenPlain(task.subtasks, depth + 1, String(task.id), [...ancestors, task.id]),
  ])
}

export function TaskView({
  title,
  tasks,
  viewId,
  children,
}: {
  title: string
  tasks: Task[]
  viewId?: number | null
  children?: ReactNode
}) {
  const { base } = usePage<{ base: string }>().props

  // Only a view owns an order, so only a view-backed list can be dragged. A
  // filter spanning projects has no single position to rewrite.
  const sortable = typeof viewId === "number"
  const roots = nest(tasks)

  // Collapsing is the opt-in, so a subtask is visible by default. Defaulting the
  // other way hid every subtask the moment the page loaded, and made a drop into
  // a parent look like the task had been lost.
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set())

  const toggle = (id: number) =>
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const renderRow = (row: Row, _dragging: boolean) => (
    <TaskRow
      task={row.task}
      open={!collapsed.has(row.task.id)}
      onToggle={() => toggle(row.task.id)}
    />
  )

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <Head title={title} />

      <div className="mx-auto w-full max-w-3xl flex-1 p-6">
        {children}

        {tasks.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ListTodo />
              </EmptyMedia>
              <EmptyTitle>Nothing here</EmptyTitle>
              <EmptyDescription>No tasks match this view.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" size="sm" render={<Link href={`${base}/items/new`} />}>
                Add the first task
              </Button>
            </EmptyContent>
          </Empty>
        ) : sortable ? (
          <TaskTree
            tasks={roots}
            viewId={viewId}
            collapsed={collapsed}
            onReveal={(id) =>
              setCollapsed((current) => {
                if (!current.has(id)) return current
                const next = new Set(current)
                next.delete(id)
                return next
              })
            }
            renderRow={renderRow}
          />
        ) : (
          <div className="flex flex-col gap-1.5">
            {flattenPlain(roots)
              .filter((row) => !row.ancestors.some((id) => collapsed.has(id)))
              .map((row) => (
              <div key={row.task.id} style={{ marginInlineStart: row.depth * 28 }}>
                {renderRow(row, false)}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
