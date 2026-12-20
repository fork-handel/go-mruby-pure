import { type ReactNode } from "react"
import { CircleDotIcon, CircleIcon, PauseCircleIcon, CircleCheckIcon, CircleXIcon } from "lucide-react"

export type WorkflowTask = {
  id: string
  title: string
  taskKey: string
  statuses: WorkflowTaskStatus[]
  dueLabel: string
  ownerLabel: string
  attachmentCount: number
  checklistCount: number
  commentCount: number
}

export type WorkflowTaskStatus =
  | "Preparing"
  | "Commercial review"
  | "Legal review"
  | "Committed"
  | "Ready"
  | "Finance review"
  | "Blocked"
  | "Confirmed"
  | "At risk"
  | "Missing"

export type WorkflowColumn = {
  id: string
  title: string
  description: string
  icon: ReactNode
  headerClassName: string
  chartClassName: string
}

export const DEFAULT_COLLAPSED_COLUMN_IDS = ["paused", "completed", "cancelled"]

export const BOARD_COLUMNS: WorkflowColumn[] = [
  {
    id: "backlog",
    title: "Backlog",
    description: "Queued for later",
    headerClassName:
      "border-zinc-200 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100",
    chartClassName: "text-zinc-500 dark:text-zinc-300",
    icon: (
      <CircleDotIcon aria-hidden="true" />
    ),
  },
  {
    id: "planned",
    title: "Planned",
    description: "Scoped and scheduled",
    headerClassName:
      "border-zinc-300 bg-zinc-200 text-zinc-950 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-50",
    chartClassName: "text-foreground/70",
    icon: (
      <CircleIcon aria-hidden="true" />
    ),
  },
  {
    id: "inProgress",
    title: "In Progress",
    description: "Active execution",
    headerClassName:
      "border-sky-500 bg-sky-500 text-sky-50 dark:border-sky-400/80 dark:bg-sky-400 dark:text-sky-950",
    chartClassName: "text-sky-500 dark:text-sky-300",
    icon: (
      <CircleDotIcon aria-hidden="true" />
    ),
  },
  {
    id: "paused",
    title: "Paused",
    description: "Waiting or blocked",
    headerClassName:
      "border-amber-300 bg-amber-400 text-amber-950 dark:border-amber-400/80 dark:bg-amber-300 dark:text-amber-950",
    chartClassName: "text-amber-500 dark:text-amber-300",
    icon: (
      <PauseCircleIcon aria-hidden="true" />
    ),
  },
  {
    id: "completed",
    title: "Completed",
    description: "Finished work",
    headerClassName:
      "border-emerald-600 bg-emerald-600 text-emerald-50 dark:border-emerald-400/80 dark:bg-emerald-400 dark:text-emerald-950",
    chartClassName: "text-emerald-600 dark:text-emerald-300",
    icon: (
      <CircleCheckIcon aria-hidden="true" />
    ),
  },
  {
    id: "cancelled",
    title: "Cancelled",
    description: "Stopped or removed",
    headerClassName:
      "border-zinc-300 bg-zinc-200 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
    chartClassName: "text-muted-foreground",
    icon: (
      <CircleXIcon aria-hidden="true" />
    ),
  },
]

export const BOARD_TASKS: Record<string, WorkflowTask[]> = {
  backlog: [
    {
      id: "task-1",
      title: "Draft renewal checklist for strategic workspace rollouts",
      taskKey: "OPS-21",
      statuses: ["Preparing", "Confirmed"],
      dueLabel: "22d",
      ownerLabel: "Nora Lee",
      attachmentCount: 1,
      checklistCount: 4,
      commentCount: 2,
    },
    {
      id: "task-8",
      title: "Collect admin feedback on workspace handoff notes",
      taskKey: "OPS-24",
      statuses: ["Preparing", "At risk"],
      dueLabel: "20d",
      ownerLabel: "Elena Torres",
      attachmentCount: 2,
      checklistCount: 3,
      commentCount: 1,
    },
    {
      id: "task-9",
      title: "Prepare checklist template for regional launch teams",
      taskKey: "OPS-27",
      statuses: ["Preparing", "Ready"],
      dueLabel: "18d",
      ownerLabel: "Marcus Chen",
      attachmentCount: 1,
      checklistCount: 5,
      commentCount: 2,
    },
  ],
  planned: [
    {
      id: "task-2",
      title: "Estimate migration scope for enterprise tenant groups",
      taskKey: "PLN-09",
      statuses: ["Commercial review", "Ready"],
      dueLabel: "16d",
      ownerLabel: "Omar Haddad",
      attachmentCount: 2,
      checklistCount: 3,
      commentCount: 1,
    },
    {
      id: "task-10",
      title: "Map reviewer roles for procurement policy updates",
      taskKey: "PLN-14",
      statuses: ["Legal review", "Confirmed"],
      dueLabel: "13d",
      ownerLabel: "Priya Shah",
      attachmentCount: 1,
      checklistCount: 4,
      commentCount: 3,
    },
  ],
  inProgress: [
    {
      id: "task-3",
      title: "Connect workspace audit stream to the activity timeline",
      taskKey: "APP-34",
      statuses: ["Commercial review", "Finance review"],
      dueLabel: "8d",
      ownerLabel: "Priya Shah",
      attachmentCount: 3,
      checklistCount: 6,
      commentCount: 4,
    },
    {
      id: "task-4",
      title: "Tune procurement approval rules for finance reviewers",
      taskKey: "FIN-18",
      statuses: ["Finance review", "At risk"],
      dueLabel: "5d",
      ownerLabel: "Marcus Chen",
      attachmentCount: 2,
      checklistCount: 5,
      commentCount: 6,
    },
    {
      id: "task-11",
      title: "Refine saved view permissions for partner workspaces",
      taskKey: "APP-41",
      statuses: ["Legal review", "Ready"],
      dueLabel: "6d",
      ownerLabel: "Liam Carter",
      attachmentCount: 2,
      checklistCount: 4,
      commentCount: 5,
    },
  ],
  paused: [
    {
      id: "task-13",
      title: "Resolve missing event payload from billing connector",
      taskKey: "BUG-11",
      statuses: ["Blocked", "Missing"],
      dueLabel: "Hold",
      ownerLabel: "Omar Haddad",
      attachmentCount: 3,
      checklistCount: 2,
      commentCount: 7,
    },
    {
      id: "task-14",
      title: "Confirm legal wording for workspace retention policy",
      taskKey: "LGL-04",
      statuses: ["Legal review", "At risk"],
      dueLabel: "Hold",
      ownerLabel: "Elena Torres",
      attachmentCount: 2,
      checklistCount: 2,
      commentCount: 5,
    },
  ],
  completed: [
    {
      id: "task-6",
      title: "Publish saved filter presets for revenue teams",
      taskKey: "APP-29",
      statuses: ["Committed", "Ready"],
      dueLabel: "Done",
      ownerLabel: "Liam Carter",
      attachmentCount: 1,
      checklistCount: 5,
      commentCount: 2,
    },
    {
      id: "task-7",
      title: "Ship workspace invite copy review",
      taskKey: "QA-07",
      statuses: ["Committed", "Confirmed"],
      dueLabel: "Done",
      ownerLabel: "Nora Lee",
      attachmentCount: 2,
      checklistCount: 4,
      commentCount: 1,
    },
    {
      id: "task-15",
      title: "Archive outdated invite banners from trial workspaces",
      taskKey: "QA-12",
      statuses: ["Committed"],
      dueLabel: "Done",
      ownerLabel: "Priya Shah",
      attachmentCount: 1,
      checklistCount: 3,
      commentCount: 2,
    },
  ],
  cancelled: [
    {
      id: "task-5",
      title: "Cancel testimonial proof rewrite after scope review",
      taskKey: "MKT-12",
      statuses: ["Blocked", "Missing"],
      dueLabel: "Closed",
      ownerLabel: "Elena Torres",
      attachmentCount: 1,
      checklistCount: 2,
      commentCount: 3,
    },
    {
      id: "task-12",
      title: "Remove duplicate approval summary from finance admin brief",
      taskKey: "MKT-18",
      statuses: ["At risk", "Missing"],
      dueLabel: "Closed",
      ownerLabel: "Nora Lee",
      attachmentCount: 1,
      checklistCount: 3,
      commentCount: 4,
    },
  ],
}