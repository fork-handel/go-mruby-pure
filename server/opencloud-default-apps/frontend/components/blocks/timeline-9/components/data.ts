import { type BadgeProps } from "@/components/reui/badge"

export type ActivityDotBadge = {
  label: string
  dotClass: string
}

export type ActivityLightBadge = {
  label: string
  variant: BadgeProps["variant"]
}

export type FinanceActivity = {
  id: number
  user: string
  avatar: string
  action: string
  target: string
  detail: string
  badges: [ActivityDotBadge] | [ActivityDotBadge, ActivityLightBadge]
  attachment?: {
    name: string
    size: string
  }
  participants?: {
    src: string
    fallback: string
  }[]
  participantCount?: number
  actions?: {
    label: string
    variant?: "default" | "outline"
  }[]
  date: string
  dateTime: string
}

export const financeActivities: FinanceActivity[] = [
  {
    id: 1,
    user: "Nadia Flores",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
    action: "approved payout batch",
    target: "ACH-4182",
    detail: "$142,800 routed to 38 merchant accounts",
    badges: [
      { label: "Payout", dotClass: "bg-success" },
      { label: "Same Day", variant: "success-light" },
    ],
    date: "5 minutes ago",
    dateTime: "2026-05-09T15:35:00+05:00",
  },
  {
    id: 2,
    user: "Theo Ramsey",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
    action: "flagged review on",
    target: "Transfer TX-9041",
    detail: "Velocity threshold exceeded for new payee",
    badges: [
      { label: "Risk", dotClass: "bg-warning" },
      { label: "High", variant: "warning-light" },
    ],
    actions: [{ label: "Review" }, { label: "Clear", variant: "outline" }],
    date: "18 minutes ago",
    dateTime: "2026-05-09T15:22:00+05:00",
  },
  {
    id: 3,
    user: "Iris Chen",
    avatar:
      "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=96&h=96&dpr=2&q=80",
    action: "reconciled ledger entry",
    target: "LDG-7749",
    detail: "Subscription invoice matched to bank settlement",
    badges: [{ label: "Ledger", dotClass: "bg-info" }],
    attachment: {
      name: "settlement-match.csv",
      size: "48kb",
    },
    date: "42 minutes ago",
    dateTime: "2026-05-09T14:58:00+05:00",
  },
  {
    id: 4,
    user: "Marcus Bell",
    avatar:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=96&h=96&dpr=2&q=80",
    action: "raised limit for",
    target: "Northstar Workspace",
    detail: "Monthly card volume increased to $850K",
    badges: [{ label: "Limit Raised", dotClass: "bg-primary" }],
    participants: [
      {
        src: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
        fallback: "SC",
      },
      {
        src: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80",
        fallback: "MR",
      },
    ],
    participantCount: 2,
    date: "1 hour ago",
    dateTime: "2026-05-09T14:40:00+05:00",
  },
  {
    id: 5,
    user: "Amara Okafor",
    avatar:
      "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=96&h=96&dpr=2&q=80",
    action: "sent invoice reminder",
    target: "INV-2098",
    detail: "Net 7 renewal balance due tomorrow",
    badges: [
      { label: "Invoice", dotClass: "bg-destructive" },
      { label: "Due Tomorrow", variant: "destructive-light" },
    ],
    attachment: {
      name: "invoice-2098.pdf",
      size: "76kb",
    },
    date: "2 hours ago",
    dateTime: "2026-05-09T13:40:00+05:00",
  },
  {
    id: 6,
    user: "Priya Shah",
    avatar:
      "https://images.unsplash.com/photo-1534751516642-a1af1ef26a56?w=96&h=96&dpr=2&q=80",
    action: "verified onboarding documents for",
    target: "KYC-1872",
    detail: "Business ownership file cleared after manual review",
    badges: [
      { label: "KYC", dotClass: "bg-focus" },
      { label: "Cleared", variant: "success-light" },
    ],
    participants: [
      {
        src: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=96&h=96&dpr=2&q=80",
        fallback: "AB",
      },
      {
        src: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=96&h=96&dpr=2&q=80",
        fallback: "LF",
      },
    ],
    date: "3 hours ago",
    dateTime: "2026-05-09T12:40:00+05:00",
  },
  {
    id: 7,
    user: "Evan Brooks",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=96&h=96&dpr=2&q=80",
    action: "opened dispute packet",
    target: "CASE-427",
    detail: "Cardholder evidence requested before processor deadline",
    badges: [
      { label: "Dispute", dotClass: "bg-warning" },
      { label: "Needs Evidence", variant: "warning-light" },
    ],
    actions: [{ label: "Upload" }, { label: "Assign", variant: "outline" }],
    date: "4 hours ago",
    dateTime: "2026-05-09T11:40:00+05:00",
  },
  {
    id: 8,
    user: "Leah Foster",
    avatar:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=96&h=96&dpr=2&q=80",
    action: "matched reserve release",
    target: "RSV-3301",
    detail: "$28,400 released after risk window expired",
    badges: [
      { label: "Reserve", dotClass: "bg-success" },
      { label: "Released", variant: "success-light" },
    ],
    attachment: {
      name: "reserve-release.pdf",
      size: "112kb",
    },
    date: "6 hours ago",
    dateTime: "2026-05-09T09:40:00+05:00",
  },
  {
    id: 9,
    user: "Caleb Stone",
    avatar:
      "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80",
    action: "updated tax profile for",
    target: "TIN-6150",
    detail: "W-9 details synced to the annual reporting workspace",
    badges: [{ label: "Tax", dotClass: "bg-info" }],
    participants: [
      {
        src: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=96&h=96&dpr=2&q=80",
        fallback: "NP",
      },
      {
        src: "https://images.unsplash.com/photo-1546961329-78bef0414d7c?w=96&h=96&dpr=2&q=80",
        fallback: "MC",
      },
    ],
    participantCount: 1,
    date: "Yesterday",
    dateTime: "2026-05-08T17:05:00+05:00",
  },
  {
    id: 10,
    user: "Maya Singh",
    avatar:
      "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
    action: "scheduled settlement hold for",
    target: "Merchant MCH-8824",
    detail: "Hold expires after processor review on Monday",
    badges: [
      { label: "Settlement", dotClass: "bg-warning" },
      { label: "Timed", variant: "info-light" },
    ],
    actions: [{ label: "View Hold", variant: "outline" }],
    date: "Yesterday",
    dateTime: "2026-05-08T13:20:00+05:00",
  },
  {
    id: 11,
    user: "Jon Bell",
    avatar:
      "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=96&h=96&dpr=2&q=80",
    action: "exported compliance packet",
    target: "AUD-5108",
    detail: "Quarterly transaction sample prepared for audit",
    badges: [
      { label: "Audit", dotClass: "bg-focus" },
      { label: "Ready", variant: "primary-light" },
    ],
    attachment: {
      name: "audit-sample.zip",
      size: "4.2mb",
    },
    date: "2 days ago",
    dateTime: "2026-05-07T16:45:00+05:00",
  },
  {
    id: 12,
    user: "Sofia Marin",
    avatar:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=96&h=96&dpr=2&q=80",
    action: "closed risk exception",
    target: "RISK-2906",
    detail: "Merchant monitoring returned to the standard review cadence",
    badges: [
      { label: "Risk", dotClass: "bg-success" },
      { label: "Closed", variant: "success-light" },
    ],
    date: "3 days ago",
    dateTime: "2026-05-06T10:10:00+05:00",
  },
]