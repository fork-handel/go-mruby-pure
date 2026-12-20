"use client"

import { router, usePage } from "@inertiajs/react"
import { useMemo, useState } from "react"

import { useHiddenCalendars } from "@/components/calendar/app-shell"
import {
  calendarColor,
  eventId,
  eventTitle,
  type Event,
  type Shared,
} from "@/components/calendar/types"
import { EventCalendar } from "@/components/reui/event-calendar/event-calendar"
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content"
import {
  EventCalendarNav,
  EventCalendarToolbar,
} from "@/components/reui/event-calendar/event-calendar-nav"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"

// The server loads a window around the anchor date rather than exactly the
// month on screen, so ordinary navigation needs no round trip; stepping out
// of it asks for the next window.
const MARGIN_DAYS = 10

const DAY = 24 * 60 * 60 * 1000

const iso = (date: Date) => date.toISOString().slice(0, 10)

export function CalendarView({
  events,
  anchor,
  from,
  to,
}: {
  events: Event[]
  anchor: string
  from: string
  to: string
}) {
  const { base, calendars } = usePage<Shared>().props
  const [date, setDate] = useState(() => new Date(`${anchor}T00:00:00`))
  const hidden = useHiddenCalendars()

  const shown: CalendarEvent[] = useMemo(
    () =>
      events
        .filter((event) => !hidden.has(event.calendar))
        .map((event) => ({
          id: eventId(event),
          title: eventTitle(event),
          start: new Date(event.starts_at ?? ""),
          end: new Date(event.ends_at ?? event.starts_at ?? ""),
          allDay: event.all_day,
          color: calendarColor(calendars.find((calendar) => calendar.name === event.calendar)),
          data: event,
        })),
    [events, hidden, calendars],
  )

  // Only when the view leaves what the server sent: the window is wide, so
  // most navigation is already loaded.
  const onDateChange = (next: Date) => {
    setDate(next)

    const edge = MARGIN_DAYS * DAY
    const outside =
      next.getTime() < new Date(`${from}T00:00:00`).getTime() + edge ||
      next.getTime() > new Date(`${to}T00:00:00`).getTime() - edge

    if (!outside) return

    router.get(
      `${base}/`,
      { date: iso(next) },
      { preserveState: true, preserveScroll: true, replace: true, only: ["events", "anchor", "from", "to"] },
    )
  }

  return (
    <EventCalendar
      events={shown}
      date={date}
      onDateChange={onDateChange}
      defaultView="month"
      views={["month", "week", "day", "agenda"]}
      weekStartsOn={1}
      nowIndicator
      scrollMode="contained"
      className="min-h-0 min-w-0 flex-1"
    >
      <div className="flex flex-wrap items-center gap-x-2 pe-2">
        <EventCalendarNav className="min-w-0 flex-1 flex-nowrap" showViewSwitcher />
        <EventCalendarToolbar className="gap-2" />
      </div>

      <EventCalendarContent />
    </EventCalendar>
  )
}
