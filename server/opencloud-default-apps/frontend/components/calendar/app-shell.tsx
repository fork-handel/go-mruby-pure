"use client"

import { usePage } from "@inertiajs/react"
import { CalendarDays } from "lucide-react"
import { createContext, useContext, useState, type ReactNode } from "react"

import { AppShell as Shell, type NavGroup } from "@/components/app-shell"
import { calendarColor, calendarLabel, type Shared } from "@/components/calendar/types"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { SidebarGroup, SidebarGroupLabel } from "@/components/ui/sidebar"

const GROUPS: readonly NavGroup[] = [{ items: [{ href: "/", label: "Calendar", icon: CalendarDays }] }]

// Which calendars are hidden is sidebar state the grid reads, so it lives in
// the shell rather than in the view that filters by it.
const HiddenCalendars = createContext<Set<string>>(new Set())

export function useHiddenCalendars() {
  return useContext(HiddenCalendars)
}

function CalendarRail({
  hidden,
  onToggle,
}: {
  hidden: Set<string>
  onToggle: (name: string) => void
}) {
  const { calendars } = usePage<Shared>().props
  if (calendars.length === 0) return null

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Calendars</SidebarGroupLabel>

      <div className="flex flex-col gap-2 px-2 py-1 group-data-[collapsible=icon]:hidden">
        {calendars.map((calendar) => (
          <div key={calendar.name} className="flex items-center gap-2">
            <Checkbox
              id={`calendar-${calendar.name}`}
              checked={!hidden.has(calendar.name)}
              onCheckedChange={() => onToggle(calendar.name)}
            />

            <span
              aria-hidden
              className="size-3 shrink-0 rounded-full border"
              style={calendarColor(calendar) ? { backgroundColor: calendarColor(calendar) } : undefined}
            />

            <Label htmlFor={`calendar-${calendar.name}`} className="min-w-0 truncate text-sm font-normal">
              {calendarLabel(calendar)}
            </Label>
          </div>
        ))}
      </div>
    </SidebarGroup>
  )
}

export function AppShell({ children }: { children?: ReactNode }) {
  const [hidden, setHidden] = useState<Set<string>>(new Set())

  const toggle = (name: string) =>
    setHidden((current) => {
      const next = new Set(current)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })

  return (
    <HiddenCalendars.Provider value={hidden}>
      <Shell
        name="Calendar"
        icon={CalendarDays}
        groups={GROUPS}
        extra={<CalendarRail hidden={hidden} onToggle={toggle} />}
      >
        {children}
      </Shell>
    </HiddenCalendars.Provider>
  )
}
