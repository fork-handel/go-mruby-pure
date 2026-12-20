export type TicketStatus = "open" | "waiting" | "resolved"
export type TicketPriority = "low" | "medium" | "high" | "urgent"
export type TicketSource = "portal" | "inbox" | "api"
export type TicketCategory = "access" | "security" | "billing" | "workflow"

export type TicketSelectOption<TValue extends string = string> = {
  value: TValue
  label: string
  description?: string
}

export type SupportMember = {
  id: string
  name: string
  role: string
  src: string
  initials: string
}

export type TicketDetailTip = {
  text: string
}

export type TicketDetailsValue = {
  dueDate: string
  status: TicketStatus
  slaMet: boolean
  priority: TicketPriority
  source: TicketSource
  channel: string
  requestForm: string
  category: TicketCategory
  notifyRequester: boolean
  tags: string[]
  collaboratorIds: string[]
}

export const STATUS_OPTIONS: TicketSelectOption<TicketStatus>[] = [
  {
    value: "open",
    label: "Open",
    description: "Active and ready for the next response.",
  },
  {
    value: "waiting",
    label: "Waiting",
    description: "Paused until requester or vendor input arrives.",
  },
  {
    value: "resolved",
    label: "Resolved",
    description: "Completed and ready for closure.",
  },
]

export const PRIORITY_OPTIONS: TicketSelectOption<TicketPriority>[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
]

export const SOURCE_OPTIONS: TicketSelectOption<TicketSource>[] = [
  { value: "portal", label: "Customer Portal" },
  { value: "inbox", label: "Shared Inbox" },
  { value: "api", label: "API Intake" },
]

export const REQUEST_FORM_OPTIONS: TicketSelectOption[] = [
  {
    value: "workspace-access",
    label: "Workspace Access",
    description: "Provisioning, group access, and app authorization.",
  },
  {
    value: "vendor-review",
    label: "Vendor Review",
    description: "Security and procurement review for new tools.",
  },
  {
    value: "billing-exception",
    label: "Billing Exception",
    description: "Invoice changes, credits, and payment routing.",
  },
  {
    value: "automation-change",
    label: "Automation Change",
    description: "Workflow updates owned by operations.",
  },
]

export const CATEGORY_OPTIONS: TicketSelectOption<TicketCategory>[] = [
  { value: "access", label: "Access Request" },
  { value: "security", label: "Security Review" },
  { value: "billing", label: "Billing Support" },
  { value: "workflow", label: "Workflow Change" },
]

export const TAG_OPTIONS = [
  "Feature",
  "VIP",
  "Automation",
  "Security",
  "Renewal",
  "Finance",
]

export const COLLABORATORS: SupportMember[] = [
  {
    id: "mira",
    name: "Mira Stone",
    role: "Identity owner",
    src: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
    initials: "MS",
  },
  {
    id: "leo",
    name: "Leo Grant",
    role: "Support lead",
    src: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
    initials: "LG",
  },
  {
    id: "nora",
    name: "Nora Vale",
    role: "Workflow admin",
    src: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=96&h=96&dpr=2&q=80",
    initials: "NV",
  },
  {
    id: "theo",
    name: "Theo Park",
    role: "Security reviewer",
    src: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=96&h=96&dpr=2&q=80",
    initials: "TP",
  },
]

export const DEFAULT_TICKET_DETAILS: TicketDetailsValue = {
  dueDate: "2026-04-30",
  status: "open",
  slaMet: true,
  priority: "medium",
  source: "portal",
  channel: "identity-access",
  requestForm: "workspace-access",
  category: "access",
  notifyRequester: true,
  tags: ["Feature", "Security"],
  collaboratorIds: ["mira", "leo"],
}

export const TICKET_TIMESTAMPS = {
  createdAt: "Jan 21, 2026 at 10:16 PM",
  updatedAt: "Just now",
}

export const TICKET_DETAIL_TIPS: TicketDetailTip[] = [
  {
    text: "Press Enter while editing a text value to save the row.",
  },
  {
    text: "Use row actions for quick updates without leaving the queue.",
  },
]