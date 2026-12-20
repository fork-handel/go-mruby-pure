import { Progress } from "@/components/ui/progress"
import { SidebarGroup } from "@/components/ui/sidebar"

import { FOCUS } from "./data"

// A single in-progress milestone with a completion bar - the sidebar-footer
// stat card (SpendingLimit pattern from app-shell-15, restated on theme tokens).
export function FocusCard() {
  const pct = Math.round((FOCUS.completed / FOCUS.total) * 100)

  return (
    <SidebarGroup className="p-0 group-data-[collapsible=icon]:hidden">
      <div className="bg-muted/40 space-y-2.5 rounded-xl border border-dashed p-3">
        <div className="text-muted-foreground flex items-center justify-between text-xs font-medium">
          <span className="whitespace-nowrap">Focus Progress</span>
          <span className="text-foreground whitespace-nowrap tabular-nums">
            {FOCUS.completed} / {FOCUS.total}
          </span>
        </div>
        <Progress value={pct} className="h-1.5" aria-label="Focus progress" />
        <div className="space-y-0.5">
          <p className="text-foreground text-sm font-semibold whitespace-nowrap">
            {FOCUS.title}
          </p>
          <p className="text-muted-foreground text-xs">{FOCUS.caption}</p>
        </div>
      </div>
    </SidebarGroup>
  )
}