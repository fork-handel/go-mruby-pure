"use client"

import { Fragment, useCallback, useMemo, useRef, useState } from "react"
import { Badge, type BadgeProps } from "@/components/reui/badge"
import {
  Gantt,
  type GanttColumn,
} from "@/components/reui/gantt/gantt"
import { GANTT_COLORS } from "@/components/reui/gantt/gantt-bar"
import { flattenResources } from "@/components/reui/gantt/gantt-lib"
import {
  GanttNav,
  GanttNavNext,
  GanttNavPrev,
  GanttNavToday,
  GanttScaleSwitcher,
  GanttTitle,
  GanttToolbar,
} from "@/components/reui/gantt/gantt-nav"
import type {
  GanttInteractions,
  GanttOccurrence,
  GanttProposedUpdate,
  GanttResource,
  GanttResourceReorder,
  GanttSlotDraft,
} from "@/components/reui/gantt/gantt-types"
import { GanttView } from "@/components/reui/gantt/gantt-view"
import { cn } from "@/lib/utils"
import { addDays, format } from "date-fns"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@/components/ui/button-group"
import { Calendar } from "@/components/ui/calendar"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox"
import {
  ContextMenuItem,
  ContextMenuSeparator,
} from "@/components/ui/context-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  buildDemoBars,
  buildTaskMeta,
  DEMO_PEOPLE,
  DEMO_TASKS,
  type DemoBar,
  type DemoPerson,
  type DemoPriority,
  type DemoStatus,
  type DemoTaskMeta,
} from "./data"
import { CircleCheckIcon, InfoIcon, AlertCircleIcon, ListChecksIcon, LockIcon, FlagIcon, PlusIcon, PencilIcon, CopyIcon, CalendarIcon, Trash2Icon, ChevronDownIcon, MoreHorizontalIcon, UsersIcon } from "lucide-react"

const ANCHOR = new Date("2026-07-19T12:00:00")

const DEMO_I18N = { labels: { resources: "Name" } }

const DEMO_RANGE_BOUNDS = {
  min: new Date("2026-01-01T00:00:00"),
  max: new Date("2027-12-31T23:59:59"),
}

const TOAST_SUCCESS_ICON = (
  <CircleCheckIcon className="size-[18px] text-green-600" aria-hidden="true" />
)
const TOAST_INFO_ICON = (
  <InfoIcon className="text-muted-foreground size-[18px]" aria-hidden="true" />
)
const TOAST_ERROR_ICON = (
  <AlertCircleIcon className="text-destructive size-[18px]" aria-hidden="true" />
)

const notifySuccess = (title: string, description: string) =>
  toast.success(title, { description, icon: TOAST_SUCCESS_ICON })
const notifyInfo = (title: string, description: string) =>
  toast(title, { description, icon: TOAST_INFO_ICON })
const notifyError = (title: string, description: string) =>
  toast.error(title, {
    description,
    icon: TOAST_ERROR_ICON,
    classNames: { icon: "text-destructive" },
  })

const STATUS_META: Record<
  DemoStatus,
  { label: string; badge: BadgeProps["variant"]; dot: string }
> = {
  todo: {
    label: "To Do",
    badge: "outline",
    dot: "border-muted-foreground/40 border-2 bg-transparent",
  },
  progress: { label: "In Progress", badge: "info-light", dot: "bg-blue-500" },
  review: { label: "In Review", badge: "warning-light", dot: "bg-amber-500" },
  done: { label: "Done", badge: "success-light", dot: "bg-emerald-500" },
}
const STATUS_OPTIONS = Object.entries(STATUS_META).map(([value, meta]) => ({
  value: value as DemoStatus,
  label: meta.label,
}))

const PRIORITY_META = {
  urgent: { label: "Urgent", flag: "text-destructive" },
  high: { label: "High", flag: "text-amber-500" },
  normal: { label: "Normal", flag: "text-blue-500" },
  low: { label: "Low", flag: "text-muted-foreground" },
} as const
const PRIORITY_OPTIONS = Object.entries(PRIORITY_META).map(([value, meta]) => ({
  value: value as DemoPriority,
  label: meta.label,
}))

const COLUMN_OPTIONS = [
  { id: "status", label: "Status" },
  { id: "assignee", label: "Assignee" },
  { id: "due", label: "Due date" },
  { id: "priority", label: "Priority" },
  { id: "updated", label: "Updated" },
] as const

const DEFAULT_VISIBLE_COLUMNS = ["status", "assignee", "due"]

const UNASSIGNED = "unassigned"
const ASSIGNEE_OPTIONS: { key: string; name: string; image?: string }[] = [
  ...DEMO_PEOPLE.map((person) => ({
    key: person.name,
    name: person.name,
    image: person.image,
  })),
  { key: UNASSIGNED, name: "Unassigned" },
]

const dayStart = (date: Date) => {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}
const dueOf = (end: Date) => dayStart(new Date(end.getTime() - 1))

const initialsOf = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")

interface Draft {
  mode: "edit" | "task" | "schedule"
  barId?: string
  taskId?: string
  groupId: string
  title: string
  start: Date
  due: Date
  color: string
  status: DemoStatus
  priority: DemoPriority
  assignees: string[]
  dependencies: string[]
  readOnly?: boolean
}

interface DemoSettings {
  weekStartsOn: 0 | 1
  scrollbars: "custom" | "native"
  interval: number
  snapDuration: number
  barLabel: "inside" | "outside" | "auto"
  timelineLines: "vertical" | "both" | "none"
  offscreenChips: boolean
  panelResize: boolean
  infiniteScroll: boolean
  checkboxes: boolean
  summaryBars: boolean
  stickyNav: boolean
  parentScheduling: boolean
  dragCreate: boolean
  zoomMax: number
  nowIndicator: boolean
  offDaysOn: boolean
  displayScheduleHint: boolean
  displayCreateTaskHint: boolean
  zoomControl: boolean
  reorder: boolean
  navButtonVariant: "ghost" | "outline" | "secondary" | "default"
  navButtonSize: "sm" | "default"
  loading: boolean
}

const DEFAULT_DEMO_INTERACTIONS: GanttInteractions = {
  drag: true,
  resize: true,
  selectSlot: true,
}

const DEFAULT_DEMO_SETTINGS: DemoSettings = {
  weekStartsOn: 0,
  scrollbars: "custom",
  interval: 60,
  snapDuration: 15,
  barLabel: "outside",
  timelineLines: "both",
  offscreenChips: true,
  panelResize: true,
  infiniteScroll: true,
  checkboxes: true,
  summaryBars: true,
  stickyNav: false,
  parentScheduling: false,
  dragCreate: false,
  zoomMax: 3,
  nowIndicator: true,
  offDaysOn: true,
  displayScheduleHint: false,
  displayCreateTaskHint: true,
  zoomControl: true,
  reorder: true,
  navButtonVariant: "ghost",
  navButtonSize: "sm",
  loading: false,
}

function subtreeIds(node: GanttResource): string[] {
  return [node.id, ...(node.children ?? []).flatMap(subtreeIds)]
}

function findSubtreeIds(nodes: GanttResource[], id: string): string[] {
  for (const node of nodes) {
    if (node.id === id) return subtreeIds(node)
    if (node.children) {
      const found = findSubtreeIds(node.children, id)
      if (found.length > 0) return found
    }
  }
  return []
}

function renameTask(
  nodes: GanttResource[],
  id: string,
  title: string
): GanttResource[] {
  return nodes.map((node) => {
    if (node.id === id) return { ...node, title }
    if (!node.children?.length) return node
    return { ...node, children: renameTask(node.children, id, title) }
  })
}

function removeTask(nodes: GanttResource[], id: string): GanttResource[] {
  return nodes.flatMap((node) => {
    if (node.id === id) return []
    if (!node.children?.length) return [node]
    return [{ ...node, children: removeTask(node.children, id) }]
  })
}

function filterTasksByAssignee(
  nodes: GanttResource[],
  taskMeta: Record<string, DemoTaskMeta>,
  hidden: Set<string>
): GanttResource[] {
  if (hidden.size === 0) return nodes
  const selfVisible = (id: string) => {
    const owners = taskMeta[id]?.assignees ?? []
    return owners.length === 0
      ? !hidden.has(UNASSIGNED)
      : owners.some((name) => !hidden.has(name))
  }
  return nodes.flatMap((node) => {
    if (node.children?.length) {
      const children = filterTasksByAssignee(node.children, taskMeta, hidden)
      const ownMatch = taskMeta[node.id] !== undefined && selfVisible(node.id)
      return children.length || ownMatch ? [{ ...node, children }] : []
    }
    return selfVisible(node.id) ? [node] : []
  })
}

export function GanttDemo() {
  const [bars, setBars] = useState<DemoBar[]>(() => buildDemoBars(ANCHOR))
  const [tasks, setTasks] = useState<GanttResource[]>(DEMO_TASKS)
  const [taskMeta, setTaskMeta] = useState<Record<string, DemoTaskMeta>>(() =>
    buildTaskMeta(ANCHOR)
  )
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    DEFAULT_VISIBLE_COLUMNS
  )
  const [draft, setDraft] = useState<Draft | null>(null)
  const [conflict, setConflict] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string
    description: string
    confirmLabel: string
    run: () => void
  } | null>(null)
  const [listDraft, setListDraft] = useState<{
    mode: "create" | "rename"
    listId?: string
    title: string
  } | null>(null)
  const [interactions, setInteractions] = useState<GanttInteractions>(
    DEFAULT_DEMO_INTERACTIONS
  )
  const settings = DEFAULT_DEMO_SETTINGS
  const [hiddenAssignees, setHiddenAssignees] = useState<Set<string>>(
    () => new Set()
  )
  const toggleAssignee = (key: string) =>
    setHiddenAssignees((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const barsRef = useRef(bars)
  barsRef.current = bars
  const tasksRef = useRef(tasks)
  tasksRef.current = tasks
  const idRef = useRef(1)

  const visibleTasks = useMemo(
    () => filterTasksByAssignee(tasks, taskMeta, hiddenAssignees),
    [tasks, taskMeta, hiddenAssignees]
  )
  const isFiltering = hiddenAssignees.size > 0

  const touchTask = useCallback((taskId: string) => {
    setTaskMeta((prev) =>
      prev[taskId]
        ? { ...prev, [taskId]: { ...prev[taskId], updated: dayStart(ANCHOR) } }
        : prev
    )
  }, [])

  const findLockedConflict = useCallback(
    (start: Date, end: Date, excludeId?: string, resourceId?: string) =>
      resourceId === undefined
        ? undefined
        : barsRef.current.find(
            (bar) =>
              bar.readOnly &&
              bar.id !== excludeId &&
              bar.resourceId === resourceId &&
              bar.start < end &&
              bar.end > start
          ),
    []
  )

  const canDropEvent = useCallback(
    (update: GanttProposedUpdate) => {
      if (update.event.readOnly) return false
      return !findLockedConflict(
        update.start,
        update.end,
        update.event.id,
        update.resourceId ?? update.event.resourceId
      )
    },
    [findLockedConflict]
  )

  const handleEventUpdate = useCallback(
    (update: GanttProposedUpdate) => {
      if (update.event.readOnly) {
        notifyError("Task locked", `"${update.event.title}" can't be moved.`)
        return false
      }
      const hit = findLockedConflict(
        update.start,
        update.end,
        update.event.id,
        update.resourceId ?? update.event.resourceId
      )
      if (hit) {
        notifyError(
          "Overlap blocked",
          `That would overlap the locked "${hit.title}".`
        )
        return false
      }
      const taskId = update.resourceId ?? update.event.resourceId
      if (taskId) touchTask(taskId)
      if (update.source === "drag") {
        notifySuccess(
          "Task moved",
          `"${update.event.title}" now starts ${format(update.start, "EEE, MMM d")}.`
        )
      } else if (update.source !== "api") {
        notifySuccess(
          "Schedule updated",
          `"${update.event.title}" is due ${format(dueOf(update.end), "MMM d")}.`
        )
      }
    },
    [findLockedConflict, touchTask]
  )

  const canReorderResource = useCallback(
    (proposal: GanttResourceReorder) => proposal.resourceId !== "perf-audit",
    []
  )
  const handleResourceReorder = useCallback(
    (proposal: GanttResourceReorder) => {
      setTasks(proposal.resources)
      const title =
        flattenResources(proposal.resources).find(
          ({ resource }) => resource.id === proposal.resourceId
        )?.resource.title ?? proposal.resourceId
      notifyInfo("Task reordered", `"${title}" moved to a new position.`)
    },
    []
  )
  const handleResourceReorderReject = useCallback(
    (proposal: GanttResourceReorder) => {
      if (proposal.resourceId === "perf-audit") {
        notifyError("Task locked", "Perf audit is pinned and can't be moved.")
      }
    },
    []
  )

  const rollupByParent = useMemo(() => {
    const map = new Map<string, number | null>()
    const walk = (node: GanttResource) => {
      if (!node.children?.length) return
      const ids = new Set(subtreeIds(node).slice(1))
      let weighted = 0
      let total = 0
      let sawProgress = false
      for (const bar of bars) {
        if (!bar.resourceId || !ids.has(bar.resourceId)) continue
        const duration = Math.max(bar.end.getTime() - bar.start.getTime(), 1)
        total += duration
        if (typeof bar.progress === "number") {
          sawProgress = true
          weighted += bar.progress * duration
        }
      }
      map.set(
        node.id,
        sawProgress && total > 0 ? Math.round(weighted / total) : null
      )
      node.children.forEach(walk)
    }
    visibleTasks.forEach(walk)
    return map
  }, [visibleTasks, bars])

  const renderResourceLabel = useCallback(
    ({
      resource,
      depth,
      isGroup,
    }: {
      resource: GanttResource
      depth: number
      isGroup: boolean
    }) => {
      const rollup = isGroup ? (rollupByParent.get(resource.id) ?? null) : null
      const rollupChip =
        rollup !== null ? (
          <TooltipProvider delay={300} closeDelay={0}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <span
                    role="img"
                    aria-label={`${rollup}% complete`}
                    className="ms-0.5 inline-flex"
                  />
                }
              >
                <ProgressRing value={rollup} />
              </TooltipTrigger>
              <TooltipContent side="top">{`${rollup}% complete`}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : null
      if (depth === 0) {
        return (
          <span className="flex min-w-0 items-center gap-1.5">
            <ListChecksIcon className="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{resource.title}</span>
            {rollupChip}
          </span>
        )
      }
      const status = taskMeta[resource.id]?.status ?? "todo"
      const locked = barsRef.current.some(
        (bar) => bar.resourceId === resource.id && bar.readOnly
      )
      return (
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden
            className={cn(
              "size-2 shrink-0 rounded-full",
              STATUS_META[status].dot
            )}
          />
          <span className="truncate">{resource.title}</span>
          {locked && (
            <LockIcon className="text-muted-foreground size-3 shrink-0" aria-hidden="true" />
          )}
          {rollupChip}
        </span>
      )
    },
    [taskMeta, rollupByParent]
  )

  const barByTask = useMemo(() => {
    const map = new Map<string, DemoBar>()
    for (const bar of bars) {
      if (!bar.resourceId) continue
      const current = map.get(bar.resourceId)
      if (!current || bar.end.getTime() > current.end.getTime()) {
        map.set(bar.resourceId, bar)
      }
    }
    return map
  }, [bars])

  const taskTitleOf = useCallback(
    (taskId: string | undefined) =>
      taskId
        ? (flattenResources(tasksRef.current).find(
            ({ resource }) => resource.id === taskId
          )?.resource.title ?? "")
        : "",
    []
  )

  const openCreateTask = useCallback((groupId?: string) => {
    setConflict(null)
    setDraft({
      mode: "task",
      groupId: groupId ?? tasksRef.current[0]?.id ?? "bug-tracking",
      title: "",
      start: dayStart(ANCHOR),
      due: addDays(dayStart(ANCHOR), 2),
      color: GANTT_COLORS[0].value,
      status: "todo",
      priority: "normal",
      assignees: [],
      dependencies: [],
    })
  }, [])

  const openCreateList = useCallback(
    () => setListDraft({ mode: "create", title: "" }),
    []
  )
  const openRenameList = useCallback(
    (listId: string, title: string) =>
      setListDraft({ mode: "rename", listId, title }),
    []
  )
  const saveList = () => {
    if (!listDraft) return
    const title = listDraft.title.trim() || "Untitled List"
    if (listDraft.mode === "create") {
      setTasks((prev) => [
        ...prev,
        { id: `list-demo-${idRef.current++}`, title, children: [] },
      ])
      notifySuccess("List added", `"${title}" was created.`)
    } else if (listDraft.listId) {
      setTasks((prev) => renameTask(prev, listDraft.listId!, title))
      notifySuccess("List renamed", `Renamed to "${title}".`)
    }
    setListDraft(null)
  }

  const openSchedule = useCallback(
    (start: Date, end: Date | undefined, taskId: string | undefined) => {
      if (!taskId) return
      setConflict(null)
      const startDay = dayStart(start)
      setDraft({
        mode: "schedule",
        taskId,
        groupId: "",
        title: taskTitleOf(taskId),
        start: startDay,
        due: end ? dueOf(end) : startDay,
        color: GANTT_COLORS[0].value,
        status: "todo",
        priority: "normal",
        assignees: [],
        dependencies: [],
      })
    },
    [taskTitleOf]
  )

  const openEditBar = useCallback(
    (event: DemoBar) => {
      setConflict(null)
      setDraft({
        mode: "edit",
        barId: event.id,
        taskId: event.resourceId,
        groupId: "",
        title: event.title,
        start: dayStart(event.start),
        due: dueOf(event.end),
        color: event.color ?? GANTT_COLORS[0].value,
        status: event.resourceId
          ? (taskMeta[event.resourceId]?.status ?? "todo")
          : "todo",
        priority: event.resourceId
          ? (taskMeta[event.resourceId]?.priority ?? "normal")
          : "normal",
        assignees: event.resourceId
          ? (taskMeta[event.resourceId]?.assignees ?? [])
          : [],
        dependencies: event.dependencies ?? [],
        readOnly: event.readOnly,
      })
    },
    [taskMeta]
  )
  const openEdit = useCallback(
    (occurrence: GanttOccurrence) => openEditBar(occurrence.event as DemoBar),
    [openEditBar]
  )

  const openEditTask = useCallback(
    (taskId: string) => {
      const bar = barsRef.current.find((entry) => entry.resourceId === taskId)
      if (bar) openEditBar(bar)
      else openSchedule(dayStart(ANCHOR), undefined, taskId)
    },
    [openEditBar, openSchedule]
  )
  const toggleTaskAssignee = useCallback(
    (taskId: string, name: string) => {
      const added = !(taskMeta[taskId]?.assignees ?? []).includes(name)
      setTaskMeta((prev) => {
        const meta = prev[taskId]
        if (!meta) return prev
        const list = meta.assignees ?? []
        return {
          ...prev,
          [taskId]: {
            ...meta,
            assignees: added ? [...list, name] : list.filter((n) => n !== name),
            updated: dayStart(ANCHOR),
          },
        }
      })
      notifySuccess(
        "Assignee updated",
        added
          ? `${name} assigned to "${taskTitleOf(taskId)}".`
          : `${name} removed from "${taskTitleOf(taskId)}".`
      )
    },
    [taskMeta, taskTitleOf]
  )
  const updateStatus = useCallback(
    (taskId: string, status: DemoStatus) => {
      setTaskMeta((prev) =>
        prev[taskId]
          ? {
              ...prev,
              [taskId]: { ...prev[taskId], status, updated: dayStart(ANCHOR) },
            }
          : prev
      )
      notifySuccess(
        "Status updated",
        `"${taskTitleOf(taskId)}" marked ${STATUS_META[status].label}.`
      )
    },
    [taskTitleOf]
  )
  const updatePriority = useCallback(
    (taskId: string, priority: DemoPriority) => {
      setTaskMeta((prev) =>
        prev[taskId]
          ? {
              ...prev,
              [taskId]: {
                ...prev[taskId],
                priority,
                updated: dayStart(ANCHOR),
              },
            }
          : prev
      )
      notifySuccess(
        "Priority updated",
        `"${taskTitleOf(taskId)}" set to ${PRIORITY_META[priority].label}.`
      )
    },
    [taskTitleOf]
  )
  const deleteTaskById = useCallback(
    (taskId: string) => {
      const removed = findSubtreeIds(tasksRef.current, taskId)
      const locked = barsRef.current.find(
        (bar) =>
          bar.readOnly && bar.resourceId && removed.includes(bar.resourceId)
      )
      if (locked) {
        notifyError("Task locked", `"${locked.title}" blocks deletion.`)
        return
      }
      const title = taskTitleOf(taskId)
      setTasks((prev) => removeTask(prev, taskId))
      setBars((prev) =>
        prev.filter(
          (bar) => !bar.resourceId || !removed.includes(bar.resourceId)
        )
      )
      setTaskMeta((prev) => {
        const next = { ...prev }
        for (const id of removed) delete next[id]
        return next
      })
      notifySuccess("Removed", `"${title}" was deleted.`)
    },
    [taskTitleOf]
  )
  const requestDeleteTask = useCallback(
    (taskId: string, isList: boolean) => {
      const removed = findSubtreeIds(tasksRef.current, taskId)
      const locked = barsRef.current.find(
        (bar) =>
          bar.readOnly && bar.resourceId && removed.includes(bar.resourceId)
      )
      if (locked) {
        notifyError("Can't delete", `"${locked.title}" is locked.`)
        return
      }
      const title = taskTitleOf(taskId)
      const childCount = removed.length - 1
      const items = `${childCount} ${isList ? "task" : "subtask"}${childCount === 1 ? "" : "s"}`
      setConfirmDelete({
        title: isList ? "Delete List?" : "Delete Task?",
        description:
          childCount > 0
            ? `"${title}" and its ${items} will be permanently removed.`
            : `"${title}" will be permanently removed.`,
        confirmLabel: isList ? "Delete List" : "Delete Task",
        run: () => deleteTaskById(taskId),
      })
    },
    [taskTitleOf, deleteTaskById]
  )

  const columns = useMemo<GanttColumn[]>(() => {
    const defs: Record<string, GanttColumn> = {
      status: {
        id: "status",
        title: "Status",
        width: 96,
        render: ({ resource, depth }) => {
          const meta = taskMeta[resource.id]
          if (depth === 0 || !meta) return null
          const status = STATUS_META[meta.status]
          return (
            <Badge variant={status.badge} radius="full">
              {status.label}
            </Badge>
          )
        },
      },
      due: {
        id: "due",
        title: "Due date",
        width: 72,
        render: ({ resource, depth }) => {
          if (depth === 0) return null
          const bar = barByTask.get(resource.id)
          if (!bar) return null
          const overdue =
            dueOf(bar.end).getTime() < dayStart(ANCHOR).getTime() &&
            taskMeta[resource.id]?.status !== "done"
          return (
            <span
              className={cn(
                "truncate",
                overdue ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {format(dueOf(bar.end), "MMM d")}
            </span>
          )
        },
      },
      updated: {
        id: "updated",
        title: "Updated",
        width: 84,
        render: ({ resource, depth }) => {
          const meta = taskMeta[resource.id]
          if (depth === 0 || !meta) return null
          return (
            <span className="text-muted-foreground truncate">
              {format(meta.updated, "MMM d")}
            </span>
          )
        },
      },
      assignee: {
        id: "assignee",
        title: "Assignee",
        width: 72,
        render: ({ resource, depth }) => {
          const meta = taskMeta[resource.id]
          if (depth === 0 || !meta) return null
          return <AssigneeCell names={meta.assignees ?? []} />
        },
      },
      priority: {
        id: "priority",
        title: "Priority",
        width: 96,
        render: ({ resource, depth }) => {
          const meta = taskMeta[resource.id]
          if (depth === 0 || !meta) return null
          const priority = PRIORITY_META[meta.priority]
          return (
            <span className="flex min-w-0 items-center gap-1.5">
              <FlagIcon className={cn("size-3 shrink-0", priority.flag)} aria-hidden="true" />
              <span className="text-muted-foreground truncate">
                {priority.label}
              </span>
            </span>
          )
        },
      },
    }
    const dataColumns = COLUMN_OPTIONS.filter((option) =>
      visibleColumns.includes(option.id)
    ).map((option) => defs[option.id])
    const actionsColumn: GanttColumn = {
      id: "actions",
      title: "",
      width: 32,
      render: ({ resource, depth }) => (
        <RowActionsMenu
          resource={resource}
          isList={depth === 0}
          meta={taskMeta[resource.id]}
          hasBar={barByTask.has(resource.id)}
          onEdit={openEditTask}
          onAddTask={openCreateTask}
          onRenameList={openRenameList}
          onAssign={toggleTaskAssignee}
          onStatus={updateStatus}
          onPriority={updatePriority}
          onDelete={requestDeleteTask}
        />
      ),
    }
    return [...dataColumns, actionsColumn]
  }, [
    barByTask,
    taskMeta,
    visibleColumns,
    openEditTask,
    openCreateTask,
    openRenameList,
    toggleTaskAssignee,
    updateStatus,
    updatePriority,
    requestDeleteTask,
  ])

  const columnsMenu = (
    <DropdownMenu>
      <TooltipProvider delay={600} closeDelay={0} timeout={300}>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Add or remove columns"
                    className="text-muted-foreground hover:text-foreground"
                  />
                }
              />
            }
          >
            <PlusIcon className="size-3.5" aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent side="bottom">Add or remove columns</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Columns</DropdownMenuLabel>
          {COLUMN_OPTIONS.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.id}
              checked={visibleColumns.includes(option.id)}
              onCheckedChange={(checked: boolean) =>
                setVisibleColumns((prev) =>
                  COLUMN_OPTIONS.map((candidate) => candidate.id).filter(
                    (id) => (id === option.id ? checked : prev.includes(id))
                  )
                )
              }
            >
              {option.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  const editedBarId = draft?.barId
  const dependencyChoices = useMemo(() => {
    const dependents = new Map<string, string[]>()
    for (const bar of bars) {
      for (const dep of bar.dependencies ?? []) {
        const entry = dependents.get(dep)
        if (entry) entry.push(bar.id)
        else dependents.set(dep, [bar.id])
      }
    }
    const downstream = new Set<string>()
    if (editedBarId) {
      const queue = [editedBarId]
      while (queue.length > 0) {
        const current = queue.pop()!
        for (const next of dependents.get(current) ?? []) {
          if (!downstream.has(next)) {
            downstream.add(next)
            queue.push(next)
          }
        }
      }
    }
    return bars.filter(
      (bar) => bar.id !== editedBarId && !downstream.has(bar.id)
    )
  }, [bars, editedBarId])

  const saveDraft = () => {
    if (!draft) return
    const start = dayStart(draft.start)
    const end = addDays(dayStart(draft.due), 1)
    if (end <= start) {
      setConflict("Due must be on or after start.")
      return
    }
    const hit = findLockedConflict(start, end, draft.barId, draft.taskId)
    if (hit) {
      setConflict(`Overlaps the locked "${hit.title}" bar.`)
      return
    }
    const title = draft.title.trim() || "Untitled"
    const dependencies =
      draft.dependencies.length > 0 ? draft.dependencies : undefined
    if (draft.mode === "edit" && draft.barId) {
      setBars((prev) =>
        prev.map((bar) =>
          bar.id === draft.barId
            ? { ...bar, title, start, end, color: draft.color, dependencies }
            : bar
        )
      )
      if (draft.taskId) {
        if (draft.barId === `bar-${draft.taskId}`) {
          setTasks((prev) => renameTask(prev, draft.taskId!, title))
        }
        setTaskMeta((prev) =>
          prev[draft.taskId!]
            ? {
                ...prev,
                [draft.taskId!]: {
                  ...prev[draft.taskId!],
                  status: draft.status,
                  priority: draft.priority,
                  assignees: draft.assignees,
                  updated: dayStart(ANCHOR),
                },
              }
            : prev
        )
      }
    } else if (draft.mode === "schedule" && draft.taskId) {
      setBars((prev) => [
        ...prev,
        {
          id: `bar-demo-${idRef.current++}`,
          title,
          start,
          end,
          allDay: true,
          color: draft.color,
          resourceId: draft.taskId,
          dependencies,
        },
      ])
      touchTask(draft.taskId)
    } else if (draft.mode === "task") {
      const taskId = `task-demo-${idRef.current++}`
      setTasks((prev) =>
        prev.map((group) =>
          group.id === draft.groupId
            ? {
                ...group,
                children: [...(group.children ?? []), { id: taskId, title }],
              }
            : group
        )
      )
      setTaskMeta((prev) => ({
        ...prev,
        [taskId]: {
          status: draft.status,
          priority: draft.priority,
          assignees: draft.assignees,
          updated: dayStart(ANCHOR),
        },
      }))
      setBars((prev) => [
        ...prev,
        {
          id: `bar-${taskId}`,
          title,
          start,
          end,
          allDay: true,
          color: draft.color,
          resourceId: taskId,
          dependencies,
        },
      ])
      notifySuccess("Task added", `"${title}" added to the list.`)
    }
    setDraft(null)
  }

  const deleteDraftTask = () => {
    if (!draft?.taskId || draft.readOnly) return
    const removed = findSubtreeIds(tasksRef.current, draft.taskId)
    const locked = barsRef.current.find(
      (bar) =>
        bar.readOnly && bar.resourceId && removed.includes(bar.resourceId)
    )
    if (locked) {
      notifyError("Task locked", `"${locked.title}" blocks deletion.`)
      return
    }
    const title = taskTitleOf(draft.taskId)
    setTasks((prev) => removeTask(prev, draft.taskId!))
    setBars((prev) =>
      withoutBars(
        prev,
        (bar) => !!bar.resourceId && removed.includes(bar.resourceId)
      )
    )
    setTaskMeta((prev) => {
      const next = { ...prev }
      for (const id of removed) delete next[id]
      return next
    })
    setDraft(null)
    notifySuccess("Removed", `"${title}" was deleted.`)
  }

  const copyTaskLink = (bar: DemoBar) => {
    const base = typeof window !== "undefined" ? window.location.origin : ""
    navigator.clipboard
      ?.writeText(`${base}/tasks/${bar.resourceId ?? bar.id}`)
      .catch(() => {})
    notifySuccess("Link copied", "Task link copied to your clipboard.")
  }
  const unscheduleBar = (bar: DemoBar) => {
    if (bar.readOnly) {
      notifyError("Task locked", `"${bar.title}" can't be unscheduled.`)
      return
    }
    setBars((prev) => prev.filter((entry) => entry.id !== bar.id))
    notifyInfo("Unscheduled", `"${bar.title}" removed from the timeline.`)
  }
  const withoutBars = (
    list: DemoBar[],
    drop: (bar: DemoBar) => boolean
  ): DemoBar[] => {
    const dropped = new Set(list.filter(drop).map((bar) => bar.id))
    return list
      .filter((bar) => !dropped.has(bar.id))
      .map((bar) =>
        bar.dependencies?.some((id) => dropped.has(id))
          ? {
              ...bar,
              dependencies: bar.dependencies.filter((id) => !dropped.has(id)),
            }
          : bar
      )
  }

  const deleteBarTask = (bar: DemoBar) => {
    if (bar.readOnly) {
      notifyError("Task locked", `"${bar.title}" can't be deleted.`)
      return
    }
    const taskId = bar.resourceId
    if (!taskId) {
      setBars((prev) => withoutBars(prev, (entry) => entry.id === bar.id))
      return
    }
    const removed = findSubtreeIds(tasksRef.current, taskId)
    const title = taskTitleOf(taskId)
    setTasks((prev) => removeTask(prev, taskId))
    setBars((prev) =>
      withoutBars(
        prev,
        (entry) => !!entry.resourceId && removed.includes(entry.resourceId)
      )
    )
    setTaskMeta((prev) => {
      const next = { ...prev }
      for (const id of removed) delete next[id]
      return next
    })
    notifySuccess("Removed", `"${title}" was deleted.`)
  }
  const requestDeleteBar = (bar: DemoBar) => {
    if (bar.readOnly) {
      notifyError("Can't delete", `"${bar.title}" is locked.`)
      return
    }
    setConfirmDelete({
      title: "Delete Task?",
      description: `"${bar.title}" will be permanently removed.`,
      confirmLabel: "Delete Task",
      run: () => deleteBarTask(bar),
    })
  }

  const groups = tasks.map((group) => ({ id: group.id, title: group.title }))

  return (
    <div className="bg-background flex h-svh w-full flex-col p-4">
      <Card className="min-h-0 flex-1 gap-0! p-0!">
        <Gantt
          events={bars}
          onEventsChange={setBars}
          defaultScale="month"
          defaultDate={ANCHOR}
          rangeBounds={DEMO_RANGE_BOUNDS}
          resources={visibleTasks}
          interactions={interactions}
          onInteractionsChange={setInteractions}
          weekStartsOn={settings.weekStartsOn}
          loading={settings.loading}
          snapDuration={settings.snapDuration}
          interval={settings.interval}
          scrollbars={settings.scrollbars}
          nowIndicator={settings.nowIndicator}
          offDays={settings.offDaysOn}
          displayScheduleHint={settings.displayScheduleHint}
          displayCreateTaskHint={settings.displayCreateTaskHint}
          dragCreate={settings.dragCreate}
          onCreateTask={() => openCreateTask()}
          canCreateTask={() => true}
          zoomControl={settings.zoomControl}
          barLabel={settings.barLabel}
          timelineLines={settings.timelineLines}
          offscreenIndicators={settings.offscreenChips}
          stickyNav={settings.stickyNav}
          parentScheduling={settings.parentScheduling}
          rowCheckboxes={settings.checkboxes}
          summaryBars={settings.summaryBars}
          zoomRange={{ min: 0.5, max: settings.zoomMax }}
          infiniteScroll={settings.infiniteScroll}
          navButtonVariant={settings.navButtonVariant}
          navButtonSize={settings.navButtonSize}
          columns={columns}
          columnsMenu={columnsMenu}
          scheduleMode="single"
          treePanel={{ width: 520, resizable: settings.panelResize }}
          i18n={DEMO_I18N}
          onEventClick={openEdit}
          onSlotClick={(slot) =>
            openSchedule(slot.date, slot.end, slot.resourceId)
          }
          onSelectSlot={(slot: GanttSlotDraft) =>
            openSchedule(slot.start, slot.end, slot.resourceId)
          }
          onEventUpdate={handleEventUpdate}
          canDropEvent={canDropEvent}
          canSelectSlot={(slot) => {
            if (
              slot.resourceId &&
              barsRef.current.some((bar) => bar.resourceId === slot.resourceId)
            ) {
              return false
            }
            return !findLockedConflict(
              slot.start,
              slot.end,
              undefined,
              slot.resourceId
            )
          }}
          onResourceReorder={
            settings.reorder && !isFiltering ? handleResourceReorder : undefined
          }
          onResourceReorderReject={
            settings.reorder && !isFiltering
              ? handleResourceReorderReject
              : undefined
          }
          canReorderResource={canReorderResource}
          renderResourceLabel={renderResourceLabel}
          renderEventMenu={({ occurrence }) => {
            const bar = occurrence.event as DemoBar
            return (
              <>
                <ContextMenuItem onClick={() => openEdit(occurrence)}>
                  <PencilIcon className="size-4" aria-hidden="true" />
                  Edit Task
                </ContextMenuItem>
                <ContextMenuItem onClick={() => copyTaskLink(bar)}>
                  <CopyIcon className="size-4" aria-hidden="true" />
                  Copy Task Link
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem
                  onClick={() => unscheduleBar(bar)}
                  disabled={bar.readOnly}
                >
                  <CalendarIcon className="size-4" aria-hidden="true" />
                  Unschedule
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem
                  variant="destructive"
                  onClick={() => requestDeleteBar(bar)}
                  disabled={bar.readOnly}
                >
                  <Trash2Icon className="size-4" aria-hidden="true" />
                  Delete Task
                </ContextMenuItem>
              </>
            )
          }}
          className="min-h-0 flex-1"
        >
          {/* One bordered header row: GanttNav owns the border + padding, so
              nav controls and the toolbar sit together without a second rule. */}
          <GanttNav>
            <TooltipProvider delay={600} closeDelay={0} timeout={300}>
              <GanttNavToday />
              <GanttScaleSwitcher />
              <div className="flex items-center">
                <GanttNavPrev />
                <GanttNavNext />
              </div>
              <GanttTitle />
              <div className="grow" />
              <GanttToolbar>
                <TaskAssigneeMenu
                  options={ASSIGNEE_OPTIONS}
                  hidden={hiddenAssignees}
                  onToggle={toggleAssignee}
                />
                {/* Split control: primary adds a task, the menu adds a task
                    or a new list. A ButtonGroupSeparator divides the two. */}
                <ButtonGroup className="**:data-[slot=button]:border-r-0">
                  <Button onClick={() => openCreateTask()}>
                    <PlusIcon className="size-4" aria-hidden="true" />
                    Add Task
                  </Button>
                  <ButtonGroupSeparator className="bg-primary/72" />
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          size="icon"
                          aria-label="More create options"
                          className="border-primary-foreground/20 w-7! rounded-l-none border-l"
                        />
                      }
                    >
                      <ChevronDownIcon className="size-4" aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openCreateTask()}>
                        <PlusIcon className="size-4" aria-hidden="true" />
                        New Task
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={openCreateList}>
                        <ListChecksIcon className="size-4" aria-hidden="true" />
                        New List
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </ButtonGroup>
              </GanttToolbar>
            </TooltipProvider>
          </GanttNav>
          <GanttView />
        </Gantt>
      </Card>

      <Dialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) setDraft(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {draft?.mode === "edit"
                ? "Edit Task"
                : draft?.mode === "schedule"
                  ? "Schedule Task"
                  : "New Task"}
            </DialogTitle>
            <DialogDescription>
              {draft?.mode === "edit"
                ? "Update the task details below."
                : draft?.mode === "schedule"
                  ? `Adds another bar to "${taskTitleOf(draft?.taskId)}".`
                  : "Fill in the details for the new task."}
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="mt-2 flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="gantt-demo-title">Title</Label>
                <Input
                  id="gantt-demo-title"
                  value={draft.title}
                  disabled={draft.readOnly}
                  autoFocus
                  onChange={(e) =>
                    setDraft({ ...draft, title: e.target.value })
                  }
                  placeholder="Task title"
                />
              </div>
              {draft.mode === "task" && (
                <div className="flex flex-col gap-1.5">
                  <Label>List</Label>
                  <Select
                    value={draft.groupId}
                    onValueChange={(value: string | null) => {
                      if (value) setDraft({ ...draft, groupId: value })
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {(current: string | null) => {
                          const group = groups.find((g) => g.id === current)
                          return group?.title ?? "Select group"
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {groups.map((group) => (
                        <SelectItem key={group.id} value={group.id}>
                          {group.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {draft.mode !== "schedule" && (
                <div className="flex flex-col gap-1.5">
                  <Label>Status</Label>
                  <Select
                    value={draft.status}
                    onValueChange={(value: string | null) => {
                      if (value)
                        setDraft({ ...draft, status: value as DemoStatus })
                    }}
                    disabled={draft.readOnly}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {(current: string | null) => (
                          <span className="flex items-center gap-2">
                            <span
                              aria-hidden
                              className={cn(
                                "size-2 shrink-0 rounded-full",
                                STATUS_META[(current as DemoStatus) ?? "todo"]
                                  .dot
                              )}
                            />
                            {
                              STATUS_META[(current as DemoStatus) ?? "todo"]
                                .label
                            }
                          </span>
                        )}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {STATUS_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <span className="flex items-center gap-2">
                            <span
                              aria-hidden
                              className={cn(
                                "size-2 shrink-0 rounded-full",
                                STATUS_META[option.value].dot
                              )}
                            />
                            {option.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {draft.mode !== "schedule" && (
                <div className="flex flex-col gap-1.5">
                  <Label>Priority</Label>
                  <Select
                    value={draft.priority}
                    onValueChange={(value: string | null) => {
                      if (value)
                        setDraft({ ...draft, priority: value as DemoPriority })
                    }}
                    disabled={draft.readOnly}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {(current: string | null) => {
                          const priority =
                            PRIORITY_META[(current as DemoPriority) ?? "normal"]
                          return (
                            <span className="flex items-center gap-2">
                              <FlagIcon className={cn("size-3.5", priority.flag)} aria-hidden="true" />
                              {priority.label}
                            </span>
                          )
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {PRIORITY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <span className="flex items-center gap-2">
                            <FlagIcon className={cn(
                                                                  "size-3.5",
                                                                  PRIORITY_META[option.value].flag
                                                                )} aria-hidden="true" />
                            {option.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {draft.mode !== "schedule" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="gantt-demo-assignees">Assignee</Label>
                  <AssigneeCombobox
                    id="gantt-demo-assignees"
                    value={draft.assignees}
                    onChange={(assignees) => setDraft({ ...draft, assignees })}
                    disabled={draft.readOnly}
                  />
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="gantt-demo-depends-on">Depends on</Label>
                {/* choices already exclude this bar and its whole downstream
                    closure, so a cycle cannot even be expressed */}
                <DependsOnCombobox
                  id="gantt-demo-depends-on"
                  choices={dependencyChoices}
                  value={draft.dependencies}
                  onChange={(dependencies) =>
                    setDraft({ ...draft, dependencies })
                  }
                  disabled={draft.readOnly}
                />
              </div>
              <div className="flex gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Label>Start</Label>
                  <DateField
                    value={draft.start}
                    disabled={draft.readOnly}
                    onChange={(value) => setDraft({ ...draft, start: value })}
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Label>Due</Label>
                  <DateField
                    value={draft.due}
                    disabled={draft.readOnly}
                    onChange={(value) => setDraft({ ...draft, due: value })}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label>Color</Label>
                <div className="flex flex-wrap justify-end gap-1.5">
                  {GANTT_COLORS.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      aria-label={color.name}
                      aria-pressed={draft.color === color.value}
                      className={cn(
                        "size-5 cursor-pointer rounded-full border",
                        draft.color === color.value &&
                          "ring-ring ring-2 ring-offset-1"
                      )}
                      style={{ background: color.value }}
                      onClick={() => setDraft({ ...draft, color: color.value })}
                    />
                  ))}
                </div>
              </div>
              {conflict && (
                <p className="text-destructive text-sm">{conflict}</p>
              )}
            </div>
          )}
          <DialogFooter>
            {draft?.mode === "edit" && draft.taskId && (
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive me-auto"
                disabled={draft.readOnly}
                onClick={() =>
                  draft.taskId &&
                  setConfirmDelete({
                    title: "Delete Task?",
                    description: `"${taskTitleOf(draft.taskId)}" will be permanently removed.`,
                    confirmLabel: "Delete Task",
                    run: deleteDraftTask,
                  })
                }
              >
                Delete Task
              </Button>
            )}
            <Button variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button onClick={saveDraft} disabled={draft?.readOnly}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={confirmDelete !== null}
        onOpenChange={(open: boolean) => {
          if (!open) setConfirmDelete(null)
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmDelete?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDelete?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                confirmDelete?.run()
                setConfirmDelete(null)
              }}
            >
              {confirmDelete?.confirmLabel ?? "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={listDraft !== null}
        onOpenChange={(open) => {
          if (!open) setListDraft(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {listDraft?.mode === "rename" ? "Rename List" : "New List"}
            </DialogTitle>
            <DialogDescription>
              {listDraft?.mode === "rename"
                ? "Update the list name."
                : "Create a new task list."}
            </DialogDescription>
          </DialogHeader>
          {listDraft && (
            <div className="mt-2 flex flex-col gap-1.5">
              <Label htmlFor="gantt-demo-list">Name</Label>
              <Input
                id="gantt-demo-list"
                value={listDraft.title}
                autoFocus
                onChange={(e) =>
                  setListDraft({ ...listDraft, title: e.target.value })
                }
                placeholder="List name"
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setListDraft(null)}>
              Cancel
            </Button>
            <Button onClick={saveList}>
              {listDraft?.mode === "rename" ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ProgressRing({ value }: { value: number }) {
  const radius = 9
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (value / 100) * circumference
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn(
        "size-4 shrink-0",
        value >= 100 ? "text-emerald-500" : "text-primary"
      )}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r={radius}
        fill="none"
        className="stroke-border"
        strokeWidth="3"
      />
      <circle
        cx="12"
        cy="12"
        r={radius}
        fill="none"
        className="stroke-current"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 12 12)"
      />
    </svg>
  )
}

function AssigneeCell({ names }: { names: string[] }) {
  const people = names
    .map((name) => DEMO_PEOPLE.find((person) => person.name === name))
    .filter((person): person is DemoPerson => Boolean(person))
  if (people.length === 0) {
    return (
      <span
        role="img"
        aria-label="Unassigned"
        className="border-muted-foreground/40 size-5 shrink-0 rounded-full border border-dashed"
      />
    )
  }
  const shown = people.slice(0, 3)
  const overflow = people.length - shown.length
  const label = people.map((person) => person.name).join(", ")
  return (
    <TooltipProvider delay={300} closeDelay={0}>
      <Tooltip>
        <TooltipTrigger
          render={
            <span role="img" aria-label={label} className="inline-flex" />
          }
        >
          <AvatarGroup className="-space-x-1.5">
            {shown.map((person) => (
              <Avatar key={person.name} className="size-5">
                <AvatarImage src={person.image} alt="" />
                <AvatarFallback className="text-[9px]">
                  {initialsOf(person.name)}
                </AvatarFallback>
              </Avatar>
            ))}
            {overflow > 0 && (
              <AvatarGroupCount className="size-5 text-[9px]">
                +{overflow}
              </AvatarGroupCount>
            )}
          </AvatarGroup>
        </TooltipTrigger>
        <TooltipContent side="top">{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function AssigneeCombobox({
  id,
  value,
  onChange,
  disabled,
}: {
  id?: string
  value: string[]
  onChange: (names: string[]) => void
  disabled?: boolean
}) {
  const anchor = useComboboxAnchor()
  const selected = useMemo(
    () =>
      value
        .map((name) => DEMO_PEOPLE.find((person) => person.name === name))
        .filter((person): person is DemoPerson => Boolean(person)),
    [value]
  )
  return (
    <Combobox
      multiple
      disabled={disabled}
      items={DEMO_PEOPLE}
      itemToStringValue={(person: DemoPerson) => person.name}
      value={selected}
      onValueChange={(next: DemoPerson[]) =>
        onChange(next.map((person) => person.name))
      }
    >
      <ComboboxChips
        ref={anchor}
        className="has-data-[slot=combobox-chip]:pl-1"
      >
        <ComboboxValue>
          {(items: DemoPerson[]) => (
            <Fragment>
              {items.map((person) => (
                <ComboboxChip
                  key={person.name}
                  showRemove
                  className="gap-1.5 rounded-full"
                >
                  <Avatar className="size-4">
                    <AvatarImage src={person.image} alt="" />
                    <AvatarFallback className="text-[8px]">
                      {initialsOf(person.name)}
                    </AvatarFallback>
                  </Avatar>
                  {person.name}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput id={id} placeholder="Add assignees..." />
            </Fragment>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent
        anchor={anchor}
        className="w-(--anchor-width) min-w-(--anchor-width)"
      >
        <ComboboxEmpty>No people found.</ComboboxEmpty>
        <ComboboxList>
          {(person: DemoPerson) => (
            <ComboboxItem key={person.name} value={person}>
              <Item size="xs" className="p-0">
                <Avatar className="size-6">
                  <AvatarImage src={person.image} alt="" />
                  <AvatarFallback className="text-[10px]">
                    {initialsOf(person.name)}
                  </AvatarFallback>
                </Avatar>
                <ItemContent>
                  <ItemTitle className="whitespace-nowrap">
                    {person.name}
                  </ItemTitle>
                  <ItemDescription>{person.role}</ItemDescription>
                </ItemContent>
              </Item>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function DependsOnCombobox({
  id,
  choices,
  value,
  onChange,
  disabled,
}: {
  id?: string
  choices: DemoBar[]
  value: string[]
  onChange: (ids: string[]) => void
  disabled?: boolean
}) {
  const anchor = useComboboxAnchor()
  const selected = useMemo(
    () =>
      value
        .map((barId) => choices.find((bar) => bar.id === barId))
        .filter((bar): bar is DemoBar => Boolean(bar)),
    [value, choices]
  )
  return (
    <Combobox
      multiple
      disabled={disabled}
      items={choices}
      itemToStringValue={(bar: DemoBar) => bar.title}
      value={selected}
      onValueChange={(next: DemoBar[]) => onChange(next.map((bar) => bar.id))}
    >
      <ComboboxChips
        ref={anchor}
        className="has-data-[slot=combobox-chip]:pl-1"
      >
        <ComboboxValue>
          {(items: DemoBar[]) => (
            <Fragment>
              {items.map((bar) => (
                <ComboboxChip
                  key={bar.id}
                  showRemove
                  className="gap-1.5 rounded-full"
                >
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: bar.color ?? "var(--color-primary)" }}
                  />
                  {bar.title}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput id={id} placeholder="Add predecessors..." />
            </Fragment>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent
        anchor={anchor}
        className="w-(--anchor-width) min-w-(--anchor-width)"
      >
        <ComboboxEmpty>No tasks found.</ComboboxEmpty>
        <ComboboxList>
          {(bar: DemoBar) => (
            <ComboboxItem key={bar.id} value={bar}>
              <Item size="xs" className="p-0">
                <span
                  aria-hidden
                  className="ms-1 size-2 shrink-0 rounded-full"
                  style={{ background: bar.color ?? "var(--color-primary)" }}
                />
                <ItemContent>
                  <ItemTitle className="whitespace-nowrap">
                    {bar.title}
                  </ItemTitle>
                </ItemContent>
              </Item>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function RowActionsMenu({
  resource,
  isList,
  meta,
  hasBar,
  onEdit,
  onAddTask,
  onRenameList,
  onAssign,
  onStatus,
  onPriority,
  onDelete,
}: {
  resource: GanttResource
  isList: boolean
  meta?: DemoTaskMeta
  hasBar: boolean
  onEdit: (taskId: string) => void
  onAddTask: (groupId?: string) => void
  onRenameList: (listId: string, title: string) => void
  onAssign: (taskId: string, name: string) => void
  onStatus: (taskId: string, status: DemoStatus) => void
  onPriority: (taskId: string, priority: DemoPriority) => void
  onDelete: (taskId: string, isList: boolean) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label={`Actions for ${resource.title}`}
            className="text-muted-foreground hover:text-foreground"
          />
        }
      >
        <MoreHorizontalIcon className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="end" className="w-48">
        {isList ? (
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => onAddTask(resource.id)}>
              <PlusIcon className="size-4" aria-hidden="true" />
              Add Task
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onRenameList(resource.id, resource.title)}
            >
              <PencilIcon className="size-4" aria-hidden="true" />
              Rename List
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete(resource.id, isList)}
            >
              <Trash2Icon className="size-4" aria-hidden="true" />
              Delete List
            </DropdownMenuItem>
          </DropdownMenuGroup>
        ) : (
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => onEdit(resource.id)}>
              <PencilIcon className="size-4" aria-hidden="true" />
              {hasBar ? "Edit Task" : "Schedule Task"}
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <UsersIcon className="size-4" aria-hidden="true" />
                Assignee
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-48">
                {/* Multi-select: toggle each owner; no checks = unassigned. */}
                {DEMO_PEOPLE.map((person) => (
                  <DropdownMenuCheckboxItem
                    key={person.name}
                    checked={meta?.assignees?.includes(person.name) ?? false}
                    onCheckedChange={() => onAssign(resource.id, person.name)}
                  >
                    <Avatar className="size-4">
                      <AvatarImage src={person.image} alt="" />
                      <AvatarFallback className="text-[8px]">
                        {initialsOf(person.name)}
                      </AvatarFallback>
                    </Avatar>
                    {person.name}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                {/* size-4 wrapper so the status dot lines up with the icon-led
                    items above (Edit/Assignee) instead of sitting narrower. */}
                <span className="flex size-4 items-center justify-center">
                  <span
                    aria-hidden
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      STATUS_META[meta?.status ?? "todo"].dot
                    )}
                  />
                </span>
                Status
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-40">
                <DropdownMenuRadioGroup
                  value={meta?.status ?? "todo"}
                  onValueChange={(value: string) =>
                    onStatus(resource.id, value as DemoStatus)
                  }
                >
                  {STATUS_OPTIONS.map((option) => (
                    <DropdownMenuRadioItem
                      key={option.value}
                      value={option.value}
                    >
                      <span className="flex size-4 items-center justify-center">
                        <span
                          aria-hidden
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            STATUS_META[option.value].dot
                          )}
                        />
                      </span>
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <FlagIcon className={cn(
                                                      "size-4",
                                                      PRIORITY_META[meta?.priority ?? "normal"].flag
                                                    )} aria-hidden="true" />
                Priority
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-40">
                <DropdownMenuRadioGroup
                  value={meta?.priority ?? "normal"}
                  onValueChange={(value: string) =>
                    onPriority(resource.id, value as DemoPriority)
                  }
                >
                  {PRIORITY_OPTIONS.map((option) => (
                    <DropdownMenuRadioItem
                      key={option.value}
                      value={option.value}
                    >
                      <FlagIcon className={cn(
                                                    "size-4",
                                                    PRIORITY_META[option.value].flag
                                                  )} aria-hidden="true" />
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete(resource.id, isList)}
            >
              <Trash2Icon className="size-4" aria-hidden="true" />
              Delete Task
            </DropdownMenuItem>
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function DateField({
  value,
  disabled,
  onChange,
}: {
  value: Date
  disabled?: boolean
  onChange: (value: Date) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            disabled={disabled}
            className="w-full justify-start font-normal"
          />
        }
      >
        <CalendarIcon className="text-muted-foreground size-4" aria-hidden="true" />
        {format(value, "MMM d, yyyy")}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0!">
        <Calendar
          mode="single"
          selected={value}
          defaultMonth={value}
          onSelect={(next: Date | undefined) => {
            if (next) {
              onChange(next)
              setOpen(false)
            }
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

function TaskAssigneeMenu({
  options,
  hidden,
  onToggle,
}: {
  options: { key: string; name: string; image?: string }[]
  hidden: Set<string>
  onToggle: (key: string) => void
}) {
  const selected = options.filter((option) => !hidden.has(option.key))
  const shown = selected.slice(0, 4)
  const overflow = selected.length - shown.length
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            aria-label="Filter by assignee"
            className="gap-1.5"
          />
        }
      >
        {selected.length === 0 ? (
          <>
            <UsersIcon className="size-4" aria-hidden="true" />
            <span className="text-muted-foreground">None</span>
          </>
        ) : (
          <AvatarGroup className="-space-x-1.5">
            {shown.map((option) =>
              option.image ? (
                <Avatar key={option.key} className="size-5">
                  <AvatarImage src={option.image} alt="" />
                  <AvatarFallback className="text-[9px]">
                    {initialsOf(option.name)}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <span
                  key={option.key}
                  data-slot="avatar"
                  aria-hidden
                  className="bg-muted border-muted-foreground/30 flex size-5 shrink-0 rounded-full border border-dashed"
                />
              )
            )}
            {overflow > 0 && (
              <AvatarGroupCount className="size-5 text-[10px]">
                +{overflow}
              </AvatarGroupCount>
            )}
          </AvatarGroup>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-52 p-1">
        <p className="text-muted-foreground px-2 pt-1 text-xs font-medium">
          Assignee
        </p>
        <div className="flex flex-col gap-px">
          {options.map((option) => {
            const on = !hidden.has(option.key)
            return (
              <div
                key={option.key}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={`Toggle ${option.name}`}
                onClick={() => onToggle(option.key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    onToggle(option.key)
                  }
                }}
                className="hover:bg-accent flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-left"
              >
                <Checkbox
                  checked={on}
                  aria-hidden="true"
                  tabIndex={-1}
                  className="pointer-events-none"
                />
                {option.image ? (
                  <Avatar className="size-5">
                    <AvatarImage src={option.image} alt="" />
                    <AvatarFallback className="text-[9px]">
                      {initialsOf(option.name)}
                    </AvatarFallback>
                  </Avatar>
                ) : (
                  <span
                    aria-hidden
                    className="border-muted-foreground/40 size-5 shrink-0 rounded-full border border-dashed"
                  />
                )}
                <span className="min-w-0 flex-1 truncate text-sm">
                  {option.name}
                </span>
              </div>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}