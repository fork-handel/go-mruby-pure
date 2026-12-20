// CalDAV::Client#calendars and CalDAV::Event#to_h, in the parser's own
// spelling. The id, the title fallback and the colour are this app's own.

export type CalendarSummary = {
  href: string
  name: string
  display_name: string | null
  color: string | null
}

// Event#to_h, plus the calendar the route read it from.
export type Event = {
  name: string
  uid: string
  summary: string
  description: string
  location: string
  starts_at: string | null
  ends_at: string | null
  all_day: boolean
  recurrence: string[]
  calendar: string
}

export type Shared = {
  base: string
  url: string
  calendars: CalendarSummary[]
}

export function calendarLabel(calendar: CalendarSummary) {
  return calendar.display_name || calendar.name
}

// Apple's calendar-color carries an alpha pair a browser will not read.
export function calendarColor(calendar: CalendarSummary | undefined) {
  return calendar?.color ? calendar.color.slice(0, 7) : undefined
}

export function eventId(event: Event) {
  return `${event.calendar}/${event.name}`
}

export function eventTitle(event: Event) {
  return event.summary || "(No title)"
}
