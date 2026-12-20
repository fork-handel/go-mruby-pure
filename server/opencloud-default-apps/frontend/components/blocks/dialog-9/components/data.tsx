import { type FileMetadata } from "@/hooks/use-file-upload"

export type ProjectStatus =
  | "backlog"
  | "planned"
  | "in-progress"
  | "paused"
  | "completed"
  | "cancelled"
export type ProjectStatusTone =
  | "backlog"
  | "planned"
  | "inProgress"
  | "paused"
  | "completed"
  | "cancelled"
export type ProjectPriority = "none" | "low" | "medium" | "high" | "urgent"
export type ProjectLabelId = "feature" | "bug" | "improvement" | "design"

export interface ProjectStatusOption {
  value: ProjectStatus
  label: string
  tone: ProjectStatusTone
  searchText: string
}

export interface ProjectPriorityOption {
  value: ProjectPriority
  label: string
  tone: ProjectPriority
  searchText: string
}

export interface ProjectLabelOption {
  id: ProjectLabelId
  value: ProjectLabelId
  label: string
  colorClassName: string
  searchText: string
  defaultSelected?: boolean
}

export interface ProjectAssignee {
  id: string
  value: string
  name: string
  email: string
  avatar: string
  fallback: string
  searchText: string
  defaultSelected?: boolean
}

export const DEFAULT_PROJECT_COVER: FileMetadata = {
  id: "project-cover",
  name: "project-cover.jpg",
  size: 1850000,
  type: "image/jpeg",
  url: "https://picsum.photos/1200/514?random=19",
}

export const PROJECT_STATUS_OPTIONS: ProjectStatusOption[] = [
  {
    value: "backlog",
    label: "Backlog",
    tone: "backlog",
    searchText: "Backlog queued later parking lot",
  },
  {
    value: "planned",
    label: "Planned",
    tone: "planned",
    searchText: "Planned scoped scheduled ready",
  },
  {
    value: "in-progress",
    label: "In Progress",
    tone: "inProgress",
    searchText: "Active in progress execution sprint",
  },
  {
    value: "paused",
    label: "Paused",
    tone: "paused",
    searchText: "Paused blocked waiting hold",
  },
  {
    value: "completed",
    label: "Completed",
    tone: "completed",
    searchText: "Completed done shipped finished",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    tone: "cancelled",
    searchText: "Cancelled closed removed stopped",
  },
]

export const PROJECT_PRIORITY_OPTIONS: ProjectPriorityOption[] = [
  {
    value: "none",
    label: "No Priority",
    tone: "none",
    searchText: "No priority clear priority none",
  },
  {
    value: "low",
    label: "Low",
    tone: "low",
    searchText: "Low backlog nice to have",
  },
  {
    value: "medium",
    label: "Medium",
    tone: "medium",
    searchText: "Medium normal weekly tracking",
  },
  {
    value: "high",
    label: "High",
    tone: "high",
    searchText: "High critical path important",
  },
  {
    value: "urgent",
    label: "Urgent",
    tone: "urgent",
    searchText: "Urgent blocker emergency launch risk",
  },
]

export const PROJECT_LABEL_OPTIONS: ProjectLabelOption[] = [
  {
    id: "feature",
    value: "feature",
    label: "Feature",
    colorClassName: "bg-sky-500",
    searchText: "Feature product enhancement capability",
    defaultSelected: true,
  },
  {
    id: "bug",
    value: "bug",
    label: "Bug",
    colorClassName: "bg-rose-500",
    searchText: "Bug issue defect problem",
  },
  {
    id: "improvement",
    value: "improvement",
    label: "Improvement",
    colorClassName: "bg-emerald-500",
    searchText: "Improvement refinement polish optimization",
  },
  {
    id: "design",
    value: "design",
    label: "Design",
    colorClassName: "bg-violet-500",
    searchText: "Design ui ux creative visual",
    defaultSelected: true,
  },
]

export const PROJECT_ASSIGNEES: ProjectAssignee[] = [
  {
    id: "maya-stone",
    value: "maya-stone",
    name: "Maya Stone",
    email: "maya@example.com",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
    fallback: "MS",
    searchText: "Maya Stone product lead owner planning",
    defaultSelected: true,
  },
  {
    id: "leo-grant",
    value: "leo-grant",
    name: "Leo Grant",
    email: "leo@example.com",
    avatar:
      "https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=96&h=96&dpr=2&q=80",
    fallback: "LG",
    searchText: "Leo Grant design systems interface",
    defaultSelected: true,
  },
  {
    id: "nora-chen",
    value: "nora-chen",
    name: "Nora Chen",
    email: "nora@example.com",
    avatar:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=96&h=96&dpr=2&q=80",
    fallback: "NC",
    searchText: "Nora Chen engineering frontend",
  },
  {
    id: "samir-park",
    value: "samir-park",
    name: "Samir Park",
    email: "samir@example.com",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
    fallback: "SP",
    searchText: "Samir Park launch ops operations",
  },
  {
    id: "alex-johnson",
    value: "alex-johnson",
    name: "Alex Johnson",
    email: "alex@example.com",
    avatar:
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
    fallback: "AJ",
    searchText: "Alex Johnson software engineer backend",
  },
  {
    id: "sarah-chen",
    value: "sarah-chen",
    name: "Sarah Chen",
    email: "sarah@example.com",
    avatar:
      "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
    fallback: "SC",
    searchText: "Sarah Chen product manager roadmap",
  },
  {
    id: "michael-rodriguez",
    value: "michael-rodriguez",
    name: "Michael Rodriguez",
    email: "michael@example.com",
    avatar:
      "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80",
    fallback: "MR",
    searchText: "Michael Rodriguez technical lead architecture",
  },
  {
    id: "emma-wilson",
    value: "emma-wilson",
    name: "Emma Wilson",
    email: "emma@example.com",
    avatar:
      "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
    fallback: "EW",
    searchText: "Emma Wilson ux designer research",
  },
]