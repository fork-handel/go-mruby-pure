import { type ReactNode } from "react"
import { type BadgeProps } from "@/components/reui/badge"
import { ListChecksIcon, RocketIcon } from "lucide-react"

export type ActivityAttachment = {
  name: string
  size: string
}

export type ActivityBadge = {
  label: string
  icon?: ReactNode
  variant?: BadgeProps["variant"]
}

export type ActivityParticipant = {
  name: string
  avatar: string
}

export type ActivityMeta = {
  label: string
  value: string
  variant?: BadgeProps["variant"]
}

export type ActivityItem = {
  id: number
  actor: string
  action: string
  target: string
  date: string
  dateTime: string
  avatar?: string
  detail?: string
  attachments?: ActivityAttachment[]
  badges?: ActivityBadge[]
  participants?: ActivityParticipant[]
  extraParticipants?: ActivityParticipant[]
  ctaLabel?: string
  eventDate?: string
  eventTime?: string
  meta?: ActivityMeta
  progress?: number
  progressVariant?: "default" | "success"
  rating?: number
}

const taskIcon = (
  <ListChecksIcon className="size-3" aria-hidden="true" />
)

const sprintIcon = (
  <RocketIcon className="size-3" aria-hidden="true" />
)

export const activityItems: ActivityItem[] = [
  {
    id: 1,
    actor: "Dara Kim",
    action: "shared",
    target: "Launch Timeline",
    detail:
      "Uploaded the launch packet with milestone dates and planning files.",
    date: "2 min ago",
    dateTime: "2026-05-06T10:12:00+05:00",
    avatar:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=96&h=96&dpr=2&q=80",
    attachments: [
      { name: "timeline.pdf", size: "2 MB" },
      { name: "scope-notes.csv", size: "9 KB" },
    ],
    rating: 4,
    meta: { label: "Files", value: "2", variant: "info-light" },
  },
  {
    id: 2,
    actor: "Product Operations",
    action: "scheduled",
    target: "Roadmap Review",
    date: "23 min ago",
    dateTime: "2026-05-06T09:51:00+05:00",
    detail:
      "Confirmed the roadmap review agenda with product, design, and engineering leads.",
    eventDate: "Today",
    eventTime: "10:00 - 11:00 AM",
    meta: { label: "Room", value: "Huddle", variant: "info-light" },
    participants: [
      {
        name: "Nina Ortiz",
        avatar:
          "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=80&h=80&dpr=2&q=80",
      },
      {
        name: "Caleb Stone",
        avatar:
          "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&h=80&dpr=2&q=80",
      },
      {
        name: "Maya Singh",
        avatar:
          "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=80&h=80&dpr=2&q=80",
      },
    ],
    extraParticipants: [
      {
        name: "Ava Chen",
        avatar:
          "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&h=80&dpr=2&q=80",
      },
      {
        name: "Jonah Reed",
        avatar:
          "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=80&h=80&dpr=2&q=80",
      },
    ],
  },
  {
    id: 3,
    actor: "Nora Patel",
    action: "mentioned you in",
    target: "Partner Campaign",
    date: "1 hour ago",
    dateTime: "2026-05-06T09:14:00+05:00",
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=96&h=96&dpr=2&q=80",
    detail: "@Alex, can you update the partner guidelines?",
    ctaLabel: "View",
    meta: { label: "Thread", value: "Open", variant: "primary-light" },
  },
  {
    id: 4,
    actor: "Task Management",
    action: "assigned you",
    target: "Update Project Specs",
    date: "1 day ago",
    dateTime: "2026-05-05T14:30:00+05:00",
    detail:
      "Added a task to revise project specs, acceptance criteria, and delivery notes.",
    meta: { label: "Due", value: "Tomorrow", variant: "destructive-light" },
  },
  {
    id: 5,
    actor: "Engineering Team",
    action: "started sprint",
    target: "Backend Optimization",
    date: "2 days ago",
    dateTime: "2026-05-04T15:40:00+05:00",
    detail:
      "Opened API latency sprint work with schema cleanup and queue tuning.",
    progress: 68,
    progressVariant: "success",
    meta: { label: "Focus", value: "API", variant: "focus-light" },
    badges: [
      {
        label: "3 Tasks In Progress",
        icon: taskIcon,
        variant: "warning-light",
      },
      { label: "Sprint 18", icon: sprintIcon, variant: "focus-light" },
    ],
  },
]