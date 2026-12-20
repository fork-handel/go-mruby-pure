"use client"

import {
  useCallback,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"
import { Badge } from "@/components/reui/badge"
import {
  Kanban,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHandle,
  KanbanOverlay,
} from "@/components/reui/kanban"
import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"
import {
  horizontalListSortingStrategy,
  SortableContext,
} from "@dnd-kit/sortable"
import { cn } from "@/lib/utils"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemHeader,
  ItemTitle,
} from "@/components/ui/item"
import {
  BOARD_COLUMNS,
  BOARD_TASKS,
  DEFAULT_COLLAPSED_COLUMN_IDS,
  type WorkflowColumn,
  type WorkflowTask,
  type WorkflowTaskStatus,
} from "./data"
import { PlusIcon, FilterIcon, Columns3Icon, FileIcon, CalendarIcon, FlagIcon, TagIcon, ChevronLeftIcon, GripVerticalIcon } from "lucide-react"

const BOARD_COLUMN_BY_ID = new Map(
  BOARD_COLUMNS.map((column) => [column.id, column])
)

const OWNER_PROFILE_BY_NAME: Record<
  string,
  {
    initials: string
    avatar: string
    role: string
  }
> = {
  "Nora Lee": {
    initials: "NL",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
    role: "Ops",
  },
  "Omar Haddad": {
    initials: "OH",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
    role: "Planning",
  },
  "Priya Shah": {
    initials: "PS",
    avatar:
      "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=96&h=96&dpr=2&q=80",
    role: "Product",
  },
  "Marcus Chen": {
    initials: "MC",
    avatar:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=96&h=96&dpr=2&q=80",
    role: "Finance",
  },
  "Elena Torres": {
    initials: "ET",
    avatar:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=96&h=96&dpr=2&q=80",
    role: "Review",
  },
  "Liam Carter": {
    initials: "LC",
    avatar:
      "https://images.unsplash.com/photo-1504593811423-6dd665756598?w=96&h=96&dpr=2&q=80",
    role: "Quality",
  },
}

const COLUMN_HEADER_BADGE_CLASSNAME =
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap border font-semibold leading-none tracking-normal uppercase transition-colors hover:opacity-90 [&_svg]:shrink-0       h-6.5 gap-1.5 rounded-sm px-2 text-[0.6875rem] [&_svg]:size-3.5                               "

const COLUMN_COUNT_CLASSNAME =
  "text-muted-foreground inline-flex shrink-0 items-center self-center leading-none font-medium tabular-nums   h-6.5 text-[0.6875rem]           "

const COLLAPSED_COLUMN_CARD_CLASSNAME =
  "bg-muted/40 items-center self-start gap-0 overflow-hidden p-0 transition-colors   w-10.5 rounded-lg          "

const COLLAPSED_COLUMN_BUTTON_CLASSNAME =
  "h-auto min-h-0 w-full cursor-pointer flex-col gap-2 border-0 bg-transparent px-2 py-2 text-current shadow-none hover:bg-muted/70 hover:text-current aria-expanded:bg-transparent"

const COLLAPSED_COLUMN_STATE_BADGE_CLASSNAME =
  "inline-flex shrink-0 flex-col items-center justify-start border font-semibold leading-none tracking-normal uppercase transition-colors [&_svg]:shrink-0        w-6.5 gap-1.5 rounded-sm px-0 py-2 text-[0.6875rem] [&_svg]:size-3.5                                    "

const COLLAPSED_COLUMN_COUNT_CLASSNAME =
  "text-muted-foreground font-semibold leading-none tabular-nums  text-[0.625rem]      "

const TASK_TITLE_CLASSNAME =
  "line-clamp-2 w-full font-sans font-normal text-foreground   text-[0.8125rem] leading-[1.125rem]         "

const TASK_STATUS_VARIANT: Record<
  WorkflowTaskStatus,
  ComponentProps<typeof Badge>["variant"]
> = {
  Preparing: "invert-light",
  "Commercial review": "info-light",
  "Legal review": "warning-light",
  Committed: "success-light",
  Ready: "success-light",
  "Finance review": "warning-light",
  Blocked: "destructive-light",
  Confirmed: "success-light",
  "At risk": "warning-light",
  Missing: "destructive-light",
}

const TASK_INLINE_STATUS_DOT_CLASSNAME = {
  Preparing: "bg-muted-foreground",
  "Commercial review": "bg-sky-500",
  "Legal review": "bg-amber-500",
  Committed: "bg-emerald-500",
  Ready: "bg-emerald-500",
  "Finance review": "bg-amber-500",
  Blocked: "bg-rose-500",
  Confirmed: "bg-emerald-500",
  "At risk": "bg-amber-500",
  Missing: "bg-rose-500",
} satisfies Record<WorkflowTaskStatus, string>

const TASK_STATUS_LABEL = {
  Preparing: "Prep",
  "Commercial review": "Commercial",
  "Legal review": "Legal",
  Committed: "Commit",
  Ready: "Ready",
  "Finance review": "Finance",
  Blocked: "Blocked",
  Confirmed: "Confirmed",
  "At risk": "Risk",
  Missing: "Missing",
} satisfies Record<WorkflowTaskStatus, string>

function BoardScrollArea({ children }: { children: ReactNode }) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className="relative w-full pb-3"
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        className="focus-visible:ring-ring/50 w-full rounded-lg transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:outline-1"
      >
        <ScrollAreaPrimitive.Content
          data-slot="scroll-area-content"
          className="min-w-max"
        >
          {children}
        </ScrollAreaPrimitive.Content>
      </ScrollAreaPrimitive.Viewport>
      <ScrollAreaPrimitive.Scrollbar
        data-slot="scroll-area-scrollbar"
        data-orientation="horizontal"
        orientation="horizontal"
        className="flex touch-none p-px transition-colors select-none data-horizontal:h-2.5 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-2.5 data-vertical:border-l data-vertical:border-l-transparent"
      >
        <ScrollAreaPrimitive.Thumb
          data-slot="scroll-area-thumb"
          className="bg-border relative flex-1 rounded-full"
        />
      </ScrollAreaPrimitive.Scrollbar>
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function ColumnIcon({
  column,
  className,
}: {
  column: WorkflowColumn
  className?: string
}) {
  return (
    <span
      className={cn(
        "flex size-4 shrink-0 items-center justify-center leading-none [&>svg]:block [&>svg]:size-4",
        className
      )}
      aria-hidden="true"
    >
      {column.icon}
    </span>
  )
}

function ColumnBadgeLabel({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-full min-h-0 items-center leading-none">
      <span className="flex items-center leading-none">{children}</span>
    </span>
  )
}

function getOwnerProfile(ownerLabel: string) {
  return (
    OWNER_PROFILE_BY_NAME[ownerLabel] ?? {
      initials: ownerLabel
        .split("")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      avatar: "",
      role: "Owner",
    }
  )
}

function getTaskProgress(task: WorkflowTask) {
  if (task.dueLabel === "Done") {
    return 100
  }

  if (task.dueLabel === "Hold") {
    return Math.min(42, 18 + task.commentCount * 3)
  }

  return Math.min(92, 26 + task.checklistCount * 8 + task.attachmentCount * 3)
}

function TaskStatusBadge({ status }: { status: WorkflowTaskStatus }) {
  return (
    <Badge variant={TASK_STATUS_VARIANT[status]} aria-label={status}>
      {TASK_STATUS_LABEL[status]}
    </Badge>
  )
}

function TaskInlineStatus({ status }: { status: WorkflowTaskStatus }) {
  return (
    <span
      className="text-muted-foreground inline-flex min-w-0 items-center gap-1.5"
      aria-label={status}
    >
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          TASK_INLINE_STATUS_DOT_CLASSNAME[status]
        )}
        aria-hidden="true"
      />
      <span className="truncate text-xs font-medium">
        {TASK_STATUS_LABEL[status]}
      </span>
    </span>
  )
}

function TaskProgressRing({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const clampedValue = Math.max(0, Math.min(100, Math.round(value)))

  return (
    <span
      className={cn(
        "relative flex size-7 shrink-0 items-center justify-center rounded-full",
        className
      )}
      style={{
        background: `conic-gradient(currentColor ${
          clampedValue * 3.6
        }deg, color-mix(in oklab, currentColor 16%, transparent) 0deg)`,
      }}
      aria-label={`${clampedValue}% complete`}
    >
      <span className="bg-card absolute inset-0.5 rounded-full" />
      <span className="relative text-[0.625rem] leading-none font-semibold tabular-nums">
        {clampedValue}
      </span>
    </span>
  )
}

function TaskMetricButton({
  label,
  value,
  children,
}: {
  label: string
  value: string | number
  children: ReactNode
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      className="text-muted-foreground hover:bg-muted/70 hover:text-foreground h-6 gap-1 px-1.5 font-medium tabular-nums [&_svg]:size-3.5"
      aria-label={label}
    >
      {children}
      <span className="text-[0.6875rem] leading-none">{value}</span>
    </Button>
  )
}

function AddCardButton({ column }: { column: WorkflowColumn }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="text-muted-foreground hover:border-border! hover:bg-background! hover:text-foreground h-8 w-full justify-center border border-transparent bg-transparent px-2 font-normal"
      aria-label={`Add card to ${column.title}`}
    >
      <PlusIcon data-icon="inline-start" aria-hidden="true" />
      Add task
    </Button>
  )
}

function BoardToolbar() {
  return (
    <header className="px-1 py-1" aria-label="Workflow Board toolbar">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">Workflow Board</h2>
        </div>

        <div
          className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:justify-end"
          role="group"
          aria-label="Board actions"
        >
          <Button type="button" variant="outline">
            <FilterIcon data-icon="inline-start" aria-hidden="true" />
            Filters
          </Button>

          <Button type="button" variant="outline">
            <Columns3Icon data-icon="inline-start" aria-hidden="true" />
            Columns
          </Button>

          <Button type="button">
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            New task
          </Button>
        </div>
      </div>
    </header>
  )
}

function findWorkflowTask(
  columns: Record<string, WorkflowTask[]>,
  taskId: string
) {
  for (const [columnId, tasks] of Object.entries(columns)) {
    const task = tasks.find((item) => item.id === taskId)

    if (task) {
      return { columnId, task }
    }
  }

  return null
}

function getWorkflowTaskId(task: WorkflowTask) {
  return task.id
}

interface TaskCardProps extends ComponentProps<"div"> {
  task: WorkflowTask
  column: WorkflowColumn
  isOverlay?: boolean
}

function TaskCard({
  task,
  column,
  isOverlay,
  className,
  ...props
}: TaskCardProps) {
  const owner = getOwnerProfile(task.ownerLabel)
  const progress = getTaskProgress(task)

  const item = (
    <Item
      variant="outline"
      size="sm"
      className={cn("bg-card items-stretch gap-3", isOverlay && "shadow-lg")}
    >
      <ItemHeader className="min-w-0 items-start gap-3">
        <ItemContent className="min-w-0 gap-1">
          <ItemTitle className={TASK_TITLE_CLASSNAME} title={task.title}>
            {task.title}
          </ItemTitle>
          <ItemDescription className="line-clamp-none flex min-w-0 flex-wrap items-center gap-1.5 pt-0.5">
            {task.statuses.map((status, index) =>
              index === 1 ? (
                <TaskInlineStatus key={status} status={status} />
              ) : (
                <TaskStatusBadge key={status} status={status} />
              )
            )}
          </ItemDescription>
        </ItemContent>
      </ItemHeader>

      <ItemFooter className="min-w-0 items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar className="size-7">
            <AvatarImage src={owner.avatar} alt={task.ownerLabel} />
            <AvatarFallback className="text-[0.625rem] font-semibold">
              {owner.initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="text-foreground truncate text-xs font-medium">
              {task.ownerLabel}
            </div>
            <div className="text-muted-foreground truncate text-[0.6875rem]">
              {owner.role}
            </div>
          </div>
        </div>

        <TaskProgressRing
          value={progress}
          className={cn("ml-auto", column.chartClassName)}
        />
      </ItemFooter>

      <ItemFooter className="min-w-0 items-center gap-2">
        <ItemActions className="min-w-0 gap-1">
          <TaskMetricButton
            label={`${task.attachmentCount} attachments`}
            value={task.attachmentCount}
          >
            <FileIcon aria-hidden="true" />
          </TaskMetricButton>

          <TaskMetricButton
            label={`${task.checklistCount} checklist items`}
            value={task.checklistCount}
          >
            <CalendarIcon aria-hidden="true" />
          </TaskMetricButton>

          <TaskMetricButton
            label={`${task.commentCount} comments`}
            value={task.commentCount}
          >
            <FlagIcon aria-hidden="true" />
          </TaskMetricButton>
        </ItemActions>

        <ItemActions className="ml-auto">
          <TaskMetricButton
            label={`Due ${task.dueLabel}`}
            value={task.dueLabel}
          >
            <TagIcon aria-hidden="true" />
          </TaskMetricButton>
        </ItemActions>
      </ItemFooter>
    </Item>
  )

  return (
    <div
      data-slot="kanban-item"
      data-value={task.id}
      className={cn("block", className)}
      {...props}
    >
      {item}
    </div>
  )
}

function ExpandedColumn({
  column,
  tasks,
  onCollapse,
  isOverlay,
}: {
  column: WorkflowColumn
  tasks: WorkflowTask[]
  onCollapse: () => void
  isOverlay?: boolean
}) {
  return (
    <KanbanColumn value={column.id} className="w-64 shrink-0 self-start">
      <Card
        size="sm"
        className={cn(
          "bg-muted/40 group/column w-full gap-0 overflow-hidden p-0",
          isOverlay && "shadow-lg"
        )}
        aria-label={`${column.title}: ${column.description}`}
      >
        <CardHeader className="flex min-h-9 flex-row items-center gap-2 px-2 py-2">
          <span
            className={cn(
              COLUMN_HEADER_BADGE_CLASSNAME,
              column.headerClassName
            )}
          >
            <ColumnIcon column={column} />
            <ColumnBadgeLabel>{column.title}</ColumnBadgeLabel>
          </span>

          <span className={COLUMN_COUNT_CLASSNAME}>{tasks.length}</span>

          <div
            className={cn(
              "ml-auto flex items-center gap-1 opacity-0 transition-opacity group-focus-within/kanban-column:opacity-100 group-hover/kanban-column:opacity-100",
              isOverlay && "hidden"
            )}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Collapse ${column.title}`}
              onClick={onCollapse}
              className="text-muted-foreground hover:border-border! hover:bg-background! hover:text-foreground border border-transparent bg-transparent"
            >
              <ChevronLeftIcon aria-hidden="true" />
            </Button>

            <KanbanColumnHandle
              className="group-focus-within/kanban-column:opacity-100"
              render={({ className, ...handleProps }) => (
                <Button
                  {...handleProps}
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${column.title} column`}
                  className={cn(
                    "text-muted-foreground hover:border-border! hover:bg-background! hover:text-foreground border border-transparent bg-transparent",
                    className
                  )}
                >
                  <GripVerticalIcon aria-hidden="true" />
                </Button>
              )}
            />
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 px-2 pt-0 pb-2">
          <KanbanColumnContent value={column.id} className="gap-3">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} column={column} />
            ))}
          </KanbanColumnContent>

          <AddCardButton column={column} />
        </CardContent>
      </Card>
    </KanbanColumn>
  )
}

function CollapsedColumn({
  column,
  tasks,
  onExpand,
}: {
  column: WorkflowColumn
  tasks: WorkflowTask[]
  onExpand: () => void
}) {
  return (
    <KanbanColumn value={column.id} className="shrink-0 self-start">
      <Card size="sm" className={COLLAPSED_COLUMN_CARD_CLASSNAME}>
        <Button
          type="button"
          variant="ghost"
          aria-label={`Expand ${column.title}: ${column.description}`}
          aria-expanded={false}
          onClick={onExpand}
          className={COLLAPSED_COLUMN_BUTTON_CLASSNAME}
        >
          <span
            className={cn(
              COLLAPSED_COLUMN_STATE_BADGE_CLASSNAME,
              column.headerClassName
            )}
          >
            <ColumnIcon column={column} />
            <span className="flex min-h-0 items-center justify-center leading-none">
              <span className="rotate-180 truncate leading-none font-semibold [writing-mode:vertical-rl]">
                {column.title}
              </span>
            </span>
          </span>
          <span className={COLLAPSED_COLUMN_COUNT_CLASSNAME}>
            {tasks.length}
          </span>
        </Button>
      </Card>
    </KanbanColumn>
  )
}

export function KanbanBoard() {
  const [collapsedColumns, setCollapsedColumns] = useState<Set<string>>(
    () => new Set(DEFAULT_COLLAPSED_COLUMN_IDS)
  )
  const [tasksByColumn, setTasksByColumn] = useState(BOARD_TASKS)
  const columnEntries = useMemo(
    () => Object.entries(tasksByColumn),
    [tasksByColumn]
  )
  const columnIds = useMemo(
    () => columnEntries.map(([columnId]) => columnId),
    [columnEntries]
  )
  const handleTasksChange = useCallback(
    (nextTasksByColumn: Record<string, WorkflowTask[]>) => {
      setTasksByColumn((current) =>
        current === nextTasksByColumn ? current : nextTasksByColumn
      )
    },
    []
  )

  function toggleColumn(columnId: string) {
    setCollapsedColumns((current) => {
      const next = new Set(current)

      if (next.has(columnId)) {
        next.delete(columnId)
      } else {
        next.add(columnId)
      }

      return next
    })
  }

  return (
    <section className="mx-auto flex w-full max-w-[1180px] flex-col gap-4">
      <BoardToolbar />

      <Kanban
        value={tasksByColumn}
        onValueChange={handleTasksChange}
        getItemValue={getWorkflowTaskId}
        className="w-full max-w-full"
      >
        <BoardScrollArea>
          <SortableContext
            items={columnIds}
            strategy={horizontalListSortingStrategy}
          >
            <div
              data-slot="kanban-board"
              className="flex w-max items-start gap-5 p-1"
            >
              {columnEntries.map(([columnId, tasks]) => {
                const column = BOARD_COLUMN_BY_ID.get(columnId)

                if (!column) {
                  return null
                }

                const isCollapsed = collapsedColumns.has(columnId)

                return isCollapsed ? (
                  <CollapsedColumn
                    key={columnId}
                    column={column}
                    tasks={tasks}
                    onExpand={() => toggleColumn(columnId)}
                  />
                ) : (
                  <ExpandedColumn
                    key={columnId}
                    column={column}
                    tasks={tasks}
                    onCollapse={() => toggleColumn(columnId)}
                  />
                )
              })}
            </div>
          </SortableContext>
        </BoardScrollArea>

        <KanbanOverlay>
          {({ value, variant }) => {
            if (variant === "column") {
              const column = BOARD_COLUMN_BY_ID.get(String(value))

              if (!column) {
                return null
              }

              return (
                <ExpandedColumn
                  column={column}
                  tasks={tasksByColumn[String(value)] ?? []}
                  onCollapse={() => undefined}
                  isOverlay
                />
              )
            }

            const result = findWorkflowTask(tasksByColumn, String(value))

            if (!result) {
              return null
            }

            const column = BOARD_COLUMN_BY_ID.get(result.columnId)

            return column ? (
              <TaskCard task={result.task} column={column} isOverlay />
            ) : null
          }}
        </KanbanOverlay>
      </Kanban>
    </section>
  )
}