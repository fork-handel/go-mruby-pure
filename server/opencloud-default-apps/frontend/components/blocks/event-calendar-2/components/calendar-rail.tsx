"use client"

import { useMemo, useState } from "react"
import { getDayKey } from "@/components/reui/event-calendar/event-calendar-lib"
import { expandRecurrence } from "@/components/reui/event-calendar/event-calendar-recurrence"
import type { EventCalendarOccurrence } from "@/components/reui/event-calendar/event-calendar-types"
import { cn } from "@/lib/utils"
import {
  addDays,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns"
import { DayButton } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar, CalendarDayButton } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  ANCHOR,
  WEEK_STARTS_ON,
  type AppEvent,
  type CalendarCategory,
  type EventData,
} from "./data"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, PlusIcon } from "lucide-react"

const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone

const AGENDA_DAYS = 60

export function CalendarRail({
  date,
  onDateChange,
  events,
  calendars,
  hidden,
  onToggleCalendar,
  onNewCalendar,
  onEditCalendar,
  onDeleteCalendar,
  onOpenOccurrence,
  className,
}: {
  date: Date
  onDateChange: (date: Date) => void
  events: AppEvent[]
  calendars: CalendarCategory[]
  hidden: Set<string>
  onToggleCalendar: (id: string) => void
  onNewCalendar: () => void
  onEditCalendar: (calendar: CalendarCategory) => void
  onDeleteCalendar: (calendar: CalendarCategory) => void
  onOpenOccurrence: (occurrence: EventCalendarOccurrence<EventData>) => void
  className?: string
}) {
  const dateMonth = startOfMonth(date)
  const [month, setMonth] = useState(dateMonth)
  const [syncedMonth, setSyncedMonth] = useState(dateMonth)
  if (dateMonth.getTime() !== syncedMonth.getTime()) {
    setSyncedMonth(dateMonth)
    setMonth(dateMonth)
  }

  const monthRange = useMemo(() => {
    const start = startOfWeek(month, { weekStartsOn: WEEK_STARTS_ON })
    return { start, end: addDays(start, 42) }
  }, [month])

  const busyDays = useMemo(() => {
    const set = new Set<string>()
    for (const event of events) {
      for (const occurrence of expandRecurrence(event, monthRange, {
        timeZone: TIME_ZONE,
      })) {
        const last = occurrence.allDay
          ? subDays(occurrence.end, 1)
          : occurrence.end
        const lastDay = startOfDay(
          last < occurrence.start ? occurrence.start : last
        )
        for (
          let cursor = startOfDay(occurrence.start);
          cursor <= lastDay;
          cursor = addDays(cursor, 1)
        ) {
          set.add(getDayKey(cursor, TIME_ZONE))
        }
      }
    }
    return set
  }, [events, monthRange])

  const upcoming = useMemo(() => {
    const from = startOfDay(ANCHOR)
    const range = { start: from, end: addDays(from, AGENDA_DAYS) }
    return events
      .flatMap((event) =>
        expandRecurrence(event, range, { timeZone: TIME_ZONE })
      )
      .filter((occurrence) => occurrence.end >= ANCHOR)
      .sort((a, b) => a.start.getTime() - b.start.getTime())
      .slice(0, 4)
  }, [events])

  const canDelete = calendars.length > 1

  return (
    <aside className={className}>
      {/* Same ScrollArea the calendar's own views use, so the rail's scrollbar
          matches the grid's instead of showing the native OS one. */}
      <ScrollArea className="min-h-0 flex-1">
        {/* pt-2 matches the nav's py-2 so the mini calendar's month caption sits
            on the same baseline as the toolbar's Today / title row. */}
        <div className="flex flex-col gap-4 px-4 pt-2 pb-4">
          {/* Mini month picker. Paging it only browses (the grid stays put);
            selecting a day is the one write to the workspace date. Never key
            this on the month - remounting DayPicker drops keyboard focus. */}
          <Calendar
            mode="single"
            required
            selected={date}
            month={month}
            onMonthChange={setMonth}
            onSelect={(next) => next && onDateChange(next)}
            weekStartsOn={WEEK_STARTS_ON}
            buttonVariant="ghost"
            className="w-full bg-transparent p-0 [--cell-size:--spacing(8)]"
            components={{
              DayButton: ({
                day,
                modifiers,
                children,
                ...props
              }: React.ComponentProps<typeof DayButton>) => {
                const busy =
                  !modifiers.outside &&
                  busyDays.has(getDayKey(day.date, TIME_ZONE))
                return (
                  <CalendarDayButton day={day} modifiers={modifiers} {...props}>
                    {children}
                    {/* Reserve the dot slot on every day so numbers stay aligned;
                      color it only when the day carries a visible event. */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1 rounded-full",
                        busy
                          ? "bg-primary in-data-[selected-single=true]:bg-primary-foreground"
                          : "bg-transparent"
                      )}
                    />
                  </CalendarDayButton>
                )
              },
            }}
          />

          {/* Up Next */}
          <section className="flex flex-col gap-0.5">
            <SectionLabel>Up Next</SectionLabel>
            {upcoming.length > 0 ? (
              upcoming.map((occurrence) => (
                <button
                  key={occurrence.key}
                  type="button"
                  onClick={() => onOpenOccurrence(occurrence)}
                  className="hover:bg-accent focus-visible:ring-ring flex flex-col gap-0.5 rounded-md px-2 py-1.5 text-left outline-none focus-visible:ring-2"
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: occurrence.event.color }}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {occurrence.event.title}
                    </span>
                  </span>
                  <span className="text-muted-foreground flex items-center gap-1.5 ps-4 text-xs">
                    <span>{format(occurrence.start, "EEE, MMM d")}</span>
                    <Dot />
                    <span>
                      {occurrence.allDay
                        ? "All day"
                        : format(occurrence.start, "h:mm a")}
                    </span>
                  </span>
                </button>
              ))
            ) : (
              <p className="text-muted-foreground px-2 text-xs">
                Nothing scheduled.
              </p>
            )}
          </section>

          {/* Calendars */}
          <section className="flex flex-col gap-0.5">
            <SectionLabel>My Calendars</SectionLabel>
            {calendars.map((calendar) => {
              const on = !hidden.has(calendar.id)
              return (
                <div
                  key={calendar.id}
                  className="group/cal hover:bg-accent flex items-center gap-2 rounded-md px-2 py-1"
                >
                  {/* The checkbox IS the control (never wrap it in a button -
                    both façades render one, and button-in-button is invalid
                    HTML). It carries the calendar color; the tick stays white
                    on the filled state. */}
                  <Checkbox
                    checked={on}
                    onCheckedChange={() => onToggleCalendar(calendar.id)}
                    aria-label={calendar.name}
                    className="**:text-white!"
                    style={
                      on
                        ? {
                            backgroundColor: calendar.color,
                            borderColor: calendar.color,
                          }
                        : undefined
                    }
                  />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {calendar.name}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={`${calendar.name} options`}
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground shrink-0 opacity-0 group-focus-within/cal:opacity-100 group-hover/cal:opacity-100 data-[popup-open]:opacity-100"
                        />
                      }
                    >
                      <MoreHorizontalIcon className="size-4" aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => onEditCalendar(calendar)}
                      >
                        <PencilIcon aria-hidden="true" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={!canDelete}
                        onClick={() => onDeleteCalendar(calendar)}
                      >
                        <Trash2Icon aria-hidden="true" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )
            })}
            <button
              type="button"
              onClick={onNewCalendar}
              className="text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring flex items-center gap-2 rounded-md px-2 py-1 text-sm outline-none focus-visible:ring-2"
            >
              <PlusIcon className="size-4" aria-hidden="true" />
              New calendar
            </button>
          </section>
        </div>
      </ScrollArea>
    </aside>
  )
}

function Dot() {
  return (
    <span
      aria-hidden="true"
      className="bg-muted-foreground/40 size-1 shrink-0 rounded-full"
    />
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-muted-foreground mb-1.5 px-2 text-xs font-medium">
      {children}
    </span>
  )
}