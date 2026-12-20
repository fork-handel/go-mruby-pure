import type { ComponentProps } from "react"

import { Badge } from "@/components/reui/badge"

type BadgeVariant = ComponentProps<typeof Badge>["variant"]

const GOOD = ["active", "completed", "resolved", "success", "successful", "running"]
const BAD = ["failed", "error", "incident", "open", "externally_terminated", "internally_terminated"]
const QUIET = ["suspended", "deleted", "canceled", "cancelled", "skipped", "withdrawn"]

export const engineStateVariant = (state: string): BadgeVariant => {
  const value = state.trim().toLowerCase()
  if (!value) return "outline"
  if (GOOD.includes(value)) return "success-light"
  if (BAD.includes(value)) return "destructive-light"
  if (QUIET.includes(value)) return "secondary"
  return "warning-light"
}

export default function EngineStateBadge({
  state,
  fallback = "unknown",
}: {
  state: string | null | undefined
  fallback?: string
}) {
  const value = (state ?? "").trim()
  return (
    <Badge variant={engineStateVariant(value)}>
      {value ? value.toLowerCase().replace(/_/g, " ") : fallback}
    </Badge>
  )
}
