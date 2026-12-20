import { type ReactNode } from "react"
import { type BadgeProps } from "@/components/reui/badge"
import { ZapIcon, ActivityIcon, LayersIcon, BarChart3Icon, UsersIcon, ShieldCheckIcon, CodeIcon, FileTextIcon, BellIcon, MailIcon, ClipboardListIcon, SettingsIcon, UserRoundCogIcon, TrendingUp, BriefcaseBusinessIcon, PaletteIcon, PlusIcon, LayoutGridIcon, CalendarIcon } from "lucide-react"

export type RailNavItem = {
  id: string
  label: string
  icon: ReactNode
}

export type SecondaryNavItem = {
  id: string
  label: string
  icon: ReactNode
  badge?: string
  badgeVariant?: BadgeProps["variant"]
  isActive?: boolean
}

export type SecondaryNavSection = {
  id: string
  title?: string
  collapsible?: boolean
  defaultOpen?: boolean
  headerAction?: "plus"
  items: SecondaryNavItem[]
}

export type SecondaryNavData = {
  sections: SecondaryNavSection[]
}

export type Team = {
  id: string
  name: string
  members: number
  color: string
  icon: ReactNode
}

export type ActionItem = {
  id: string
  label: string
  icon: ReactNode
}

export type ToolbarItem = {
  id: string
  label: string
  icon: ReactNode
}

export const USER = {
  name: "Mira Stone",
  email: "mira@northstar.example",
  role: "Product Lead",
  initials: "MS",
  avatar:
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
} as const

export const TEAMS: Team[] = [
  {
    id: "northstar",
    name: "Thunder AI",
    members: 8,
    color: "bg-teal-600",
    icon: (
      <ZapIcon aria-hidden="true" />
    ),
  },
  {
    id: "clarity",
    name: "Clarity AI",
    members: 6,
    color: "bg-fuchsia-600",
    icon: (
      <ActivityIcon aria-hidden="true" />
    ),
  },
  {
    id: "thunder",
    name: "Thunder Labs",
    members: 12,
    color: "bg-yellow-600",
    icon: (
      <LayersIcon aria-hidden="true" />
    ),
  },
  {
    id: "bold",
    name: "Bold Studio",
    members: 4,
    color: "bg-blue-600",
    icon: (
      <LayersIcon aria-hidden="true" />
    ),
  },
]

export const RAIL_NAV: RailNavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: (
      <BarChart3Icon aria-hidden="true" />
    ),
  },
  {
    id: "network",
    label: "Network",
    icon: (
      <UsersIcon aria-hidden="true" />
    ),
  },
  {
    id: "auth",
    label: "Authentication",
    icon: (
      <ShieldCheckIcon aria-hidden="true" />
    ),
  },
  {
    id: "logs",
    label: "Security Logs",
    icon: (
      <CodeIcon aria-hidden="true" />
    ),
  },
  {
    id: "files",
    label: "Files",
    icon: (
      <FileTextIcon aria-hidden="true" />
    ),
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: (
      <BellIcon aria-hidden="true" />
    ),
  },
]

export const RAIL_FOOTER_ACTIONS: ActionItem[] = [
  {
    id: "mail",
    label: "Open Mail",
    icon: (
      <MailIcon aria-hidden="true" />
    ),
  },
  {
    id: "notes",
    label: "Open Notes",
    icon: (
      <ClipboardListIcon aria-hidden="true" />
    ),
  },
  {
    id: "settings",
    label: "Open Settings",
    icon: (
      <SettingsIcon aria-hidden="true" />
    ),
  },
]

const SOURCE_SECTIONS: SecondaryNavSection[] = [
  {
    id: "main",
    items: [
      {
        id: "home",
        label: "Home",
        icon: (
          <ZapIcon aria-hidden="true" />
        ),
      },
      {
        id: "updates",
        label: "Updates",
        isActive: true,
        icon: (
          <UsersIcon aria-hidden="true" />
        ),
      },
      {
        id: "inbox",
        label: "Inbox",
        icon: (
          <UserRoundCogIcon aria-hidden="true" />
        ),
      },
      {
        id: "clients",
        label: "Clients",
        badge: "Beta",
        badgeVariant: "destructive-light",
        icon: (
          <SettingsIcon aria-hidden="true" />
        ),
      },
      {
        id: "tasks",
        label: "My Tasks",
        icon: (
          <TrendingUp aria-hidden="true" />
        ),
      },
    ],
  },
  {
    id: "workspaces",
    title: "Workspaces",
    collapsible: true,
    defaultOpen: true,
    headerAction: "plus",
    items: [
      {
        id: "business-concepts",
        label: "Business Concepts",
        icon: (
          <BriefcaseBusinessIcon aria-hidden="true" />
        ),
      },
      {
        id: "northstar-studio",
        label: "Northstar Studio",
        icon: (
          <PaletteIcon aria-hidden="true" />
        ),
      },
      {
        id: "teams",
        label: "Teams",
        badge: "Pro",
        badgeVariant: "success-light",
        icon: (
          <UsersIcon aria-hidden="true" />
        ),
      },
      {
        id: "reports",
        label: "Reports",
        icon: (
          <BarChart3Icon aria-hidden="true" />
        ),
      },
    ],
  },
  {
    id: "communities",
    title: "Communities",
    collapsible: true,
    headerAction: "plus",
    defaultOpen: true,
    items: [
      {
        id: "create-community",
        label: "Create A Community",
        icon: (
          <PlusIcon aria-hidden="true" />
        ),
      },
      {
        id: "designers-hub",
        label: "Designers Hub",
        icon: (
          <PaletteIcon aria-hidden="true" />
        ),
      },
      {
        id: "react-js",
        label: "React Js",
        icon: (
          <CodeIcon aria-hidden="true" />
        ),
      },
      {
        id: "node-js",
        label: "Node Js",
        icon: (
          <ActivityIcon aria-hidden="true" />
        ),
      },
    ],
  },
]

export const SECONDARY_NAV: Record<string, SecondaryNavData> = {
  profile: { sections: SOURCE_SECTIONS },
  dashboard: { sections: SOURCE_SECTIONS },
  account: { sections: SOURCE_SECTIONS },
  network: { sections: SOURCE_SECTIONS },
  auth: { sections: SOURCE_SECTIONS },
  logs: { sections: SOURCE_SECTIONS },
  files: { sections: SOURCE_SECTIONS },
  notifications: { sections: SOURCE_SECTIONS },
  acl: { sections: SOURCE_SECTIONS },
}

export const TOOLBAR_ITEMS: ToolbarItem[] = [
  {
    id: "list",
    label: "List",
    icon: (
      <ClipboardListIcon aria-hidden="true" />
    ),
  },
  {
    id: "kanban",
    label: "Kanban",
    icon: (
      <LayoutGridIcon aria-hidden="true" />
    ),
  },
  {
    id: "calendar",
    label: "Calendar",
    icon: (
      <CalendarIcon aria-hidden="true" />
    ),
  },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: (
      <ZapIcon aria-hidden="true" />
    ),
  },
]