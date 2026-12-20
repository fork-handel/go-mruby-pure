import { useCallback, useMemo, useRef, useState } from "react"
import {
  EventCalendar,
  type EventCalendarRenderEventProps,
} from "@/components/reui/event-calendar/event-calendar"
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content"
import { EVENT_CALENDAR_FADE_TRUNCATE } from "@/components/reui/event-calendar/event-calendar-event"
import {
  EventCalendarNav,
  EventCalendarToolbar,
} from "@/components/reui/event-calendar/event-calendar-nav"
import type {
  EventCalendarOccurrence,
  EventCalendarProposedUpdate,
  EventCalendarRecurrenceRule,
  EventCalendarSlotDraft,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types"
import { cn } from "@/lib/utils"
import {
  addDays,
  addMinutes,
  format,
  setHours,
  startOfDay,
  subDays,
} from "date-fns"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { CalendarDialog, type CalendarDialogState } from "./calendar-dialog"
import { CalendarRail } from "./calendar-rail"
import { CalendarsMenu } from "./calendars-menu"
import {
  ANCHOR,
  buildEvents,
  CALENDARS,
  HOLIDAY,
  WEEK_STARTS_ON,
  type AppEvent,
  type CalendarCategory,
  type EventData,
} from "./data"
import { AttendeeStack } from "./event-fields"
import {
  EventSheet,
  type EventDraft,
  type EventSheetState,
} from "./event-sheet"
import { RepeatIcon, MapPinIcon, PlusIcon } from "lucide-react"

const DEFAULT_CALENDAR_ID = CALENDARS[0].id

const QUICK_ADD_HOUR = 9
const quickAddStart = (day: Date) => setHours(startOfDay(day), QUICK_ADD_HOUR)

const errorToast = (message: string) =>
  toast.error(message, { classNames: { icon: "text-destructive" } })

const WEEKDAY_NAMES: Record<string, string> = {
  MO: "Monday",
  TU: "Tuesday",
  WE: "Wednesday",
  TH: "Thursday",
  FR: "Friday",
  SA: "Saturday",
  SU: "Sunday",
}

function recurrenceLabel(
  recurrence: EventCalendarRecurrenceRule | string | undefined
): string | undefined {
  if (!recurrence) return undefined
  const freq =
    typeof recurrence === "string"
      ? recurrence.match(/FREQ=(\w+)/i)?.[1]?.toLowerCase()
      : recurrence.freq
  const labels: Record<string, string> = {
    daily: "Repeats daily",
    weekly: "Repeats weekly",
    monthly: "Repeats monthly",
    yearly: "Repeats yearly",
  }
  const base = (freq && labels[freq]) || "Repeats"
  if (typeof recurrence !== "string" && recurrence.freq === "weekly") {
    const days = (recurrence.byWeekday ?? [])
      .map((entry) => (typeof entry === "string" ? entry : entry.day))
      .map((code) => WEEKDAY_NAMES[code])
      .filter(Boolean)
    if (days.length) return `${base} on ${days.join(", ")}`
  }
  return base
}

function draftFromEvent(
  occurrence: EventCalendarOccurrence<EventData>
): EventDraft {
  const event = occurrence.event
  const { start, end } = occurrence
  const allDay = occurrence.allDay ?? false
  const lastDay = allDay ? subDays(end, 1) : end
  return {
    id: event.id,
    title: event.title,
    description: event.data?.description ?? "",
    location: event.data?.location ?? "",
    calendarId: event.resourceId ?? DEFAULT_CALENDAR_ID,
    attendees: event.data?.attendees ?? [],
    date: format(start, "yyyy-MM-dd"),
    dateEnd: format(lastDay < start ? start : lastDay, "yyyy-MM-dd"),
    start: format(start, "HH:mm"),
    end: format(end, "HH:mm"),
    allDay,
    readOnly: event.readOnly,
    recurrenceLabel: recurrenceLabel(event.recurrence),
  }
}

export function EventCalendarApp() {
  const [events, setEvents] = useState<AppEvent[]>(() => buildEvents(ANCHOR))
  const [sheet, setSheet] = useState<EventSheetState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [date, setDate] = useState<Date>(ANCHOR)
  const [hidden, setHidden] = useState<Set<string>>(() => new Set())
  const [calendars, setCalendars] = useState<CalendarCategory[]>(CALENDARS)
  const calendarById = useMemo(
    () => new Map(calendars.map((c) => [c.id, c])),
    [calendars]
  )
  const [calendarDialog, setCalendarDialog] =
    useState<CalendarDialogState | null>(null)
  const [calendarToDelete, setCalendarToDelete] =
    useState<CalendarCategory | null>(null)
  const calendarIdRef = useRef(1)

  const idRef = useRef(1)
  const eventsRef = useRef(events)
  eventsRef.current = events
  const hiddenRef = useRef(hidden)
  hiddenRef.current = hidden
  const calendarsRef = useRef(calendars)
  calendarsRef.current = calendars

  const visibleEvents = useMemo(
    () => events.filter((e) => !e.resourceId || !hidden.has(e.resourceId)),
    [events, hidden]
  )

  const handleEventsChange = useCallback((next: AppEvent[]) => {
    setEvents((prev) => {
      const hiddenEvents = prev.filter(
        (e) => e.resourceId && hiddenRef.current.has(e.resourceId)
      )
      return [...next, ...hiddenEvents]
    })
  }, [])

  const toggleCalendar = useCallback((id: string) => {
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const openCreateCalendar = useCallback(
    () => setCalendarDialog({ mode: "create" }),
    []
  )
  const openEditCalendar = useCallback(
    (calendar: CalendarCategory) =>
      setCalendarDialog({ mode: "edit", calendar }),
    []
  )

  const submitCalendar = useCallback(
    (values: { name: string; color: string }) => {
      if (!calendarDialog) return
      if (calendarDialog.mode === "edit" && calendarDialog.calendar) {
        const id = calendarDialog.calendar.id
        setCalendars((prev) =>
          prev.map((c) => (c.id === id ? { ...c, ...values } : c))
        )
        setEvents((prev) =>
          prev.map((e) =>
            e.resourceId === id ? { ...e, color: values.color } : e
          )
        )
        toast.success("Calendar updated.")
      } else {
        const id = `cal-${calendarIdRef.current++}`
        setCalendars((prev) => [...prev, { id, ...values }])
        toast.success(`${values.name} calendar added.`)
      }
      setCalendarDialog(null)
    },
    [calendarDialog]
  )

  const requestDeleteCalendar = useCallback(
    (calendar: CalendarCategory) => setCalendarToDelete(calendar),
    []
  )
  const confirmDeleteCalendar = useCallback(() => {
    if (!calendarToDelete) return
    const id = calendarToDelete.id
    setCalendars((prev) => prev.filter((c) => c.id !== id))
    setEvents((prev) => prev.filter((e) => e.resourceId !== id))
    setHidden((prev) => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
    toast.success(`${calendarToDelete.name} calendar deleted.`)
    setCalendarToDelete(null)
  }, [calendarToDelete])

  const findLockedConflict = useCallback(
    (start: Date, end: Date, excludeId?: string, calendarId?: string) =>
      eventsRef.current.find(
        (event) =>
          event.readOnly &&
          event.id !== excludeId &&
          (!event.resourceId ||
            !calendarId ||
            event.resourceId === calendarId) &&
          event.start < end &&
          event.end > start
      ),
    []
  )

  const canDropEvent = useCallback(
    (update: EventCalendarProposedUpdate<EventData>) => {
      if (update.event.readOnly) return false
      if (update.occurrence?.isRecurring) return false
      return !findLockedConflict(
        update.start,
        update.end,
        update.event.id,
        update.resourceId ?? update.event.resourceId
      )
    },
    [findLockedConflict]
  )

  const handleEventUpdate = useCallback(
    (update: EventCalendarProposedUpdate<EventData>) => {
      if (update.event.readOnly) {
        errorToast(`"${update.event.title}" is locked.`)
        return false
      }
      if (update.occurrence?.isRecurring) {
        toast.info("Recurring events keep their series schedule.", {
          classNames: { icon: "text-amber-500" },
        })
        return false
      }
      const hit = findLockedConflict(
        update.start,
        update.end,
        update.event.id,
        update.resourceId ?? update.event.resourceId
      )
      if (hit) {
        errorToast(`That would overlap the locked "${hit.title}" event.`)
        return false
      }
    },
    [findLockedConflict]
  )

  const handleDragBlocked = useCallback(
    (
      occurrence: EventCalendarOccurrence<EventData>,
      info: { gesture: "move" | "resize"; reason: string }
    ) => {
      if (info.reason === "readOnly") {
        errorToast(`"${occurrence.event.title}" is locked and can't be moved.`)
      }
    },
    []
  )

  const openCreate = useCallback(
    (date: Date, allDay = false, end?: Date, calendarId?: string) => {
      setError(null)
      const startDay = format(date, "yyyy-MM-dd")
      const lastDay =
        end && end > date
          ? format(allDay ? subDays(end, 1) : end, "yyyy-MM-dd")
          : startDay
      setSheet({
        mode: "create",
        draft: {
          title: "",
          description: "",
          location: "",
          calendarId:
            calendarId ?? calendarsRef.current[0]?.id ?? DEFAULT_CALENDAR_ID,
          attendees: [],
          date: startDay,
          dateEnd: lastDay < startDay ? startDay : lastDay,
          start: allDay ? "09:00" : format(date, "HH:mm"),
          end: allDay ? "10:00" : format(end ?? addMinutes(date, 30), "HH:mm"),
          allDay,
        },
      })
    },
    []
  )

  const openView = useCallback(
    (occurrence: EventCalendarOccurrence<EventData>) => {
      setError(null)
      setSheet({ mode: "view", draft: draftFromEvent(occurrence) })
    },
    []
  )

  const startEdit = useCallback(() => {
    setError(null)
    setSheet((prev) => (prev ? { mode: "edit", draft: prev.draft } : prev))
  }, [])

  const updateDraft = useCallback((draft: EventDraft) => {
    setSheet((prev) => (prev ? { ...prev, draft } : prev))
  }, [])

  const closeSheet = useCallback((open: boolean) => {
    if (!open) {
      setSheet(null)
      setError(null)
    }
  }, [])

  const saveDraft = useCallback(() => {
    if (!sheet) return
    const draft = sheet.draft
    const start = draft.allDay
      ? new Date(`${draft.date}T00:00:00`)
      : new Date(`${draft.date}T${draft.start}:00`)
    const end = draft.allDay
      ? addDays(new Date(`${draft.dateEnd}T00:00:00`), 1)
      : new Date(`${draft.dateEnd}T${draft.end}:00`)
    if (end <= start) {
      setError("End must be after start.")
      return
    }
    const hit = findLockedConflict(start, end, draft.id, draft.calendarId)
    if (hit) {
      setError(`Overlaps the locked "${hit.title}" event.`)
      return
    }
    const calendar = calendarById.get(draft.calendarId)
    if (!calendar) {
      setError("Choose a calendar.")
      return
    }
    const color = calendar.color
    const data: EventData = {
      description: draft.description.trim() || undefined,
      location: draft.location.trim() || undefined,
      attendees: draft.attendees.length ? draft.attendees : undefined,
    }
    const base = {
      title: draft.title.trim() || "Untitled",
      color,
      start,
      end,
      allDay: draft.allDay,
      resourceId: draft.calendarId,
      data,
    }
    if (draft.id) {
      const id = draft.id
      setEvents((prev) =>
        prev.map((event) => (event.id === id ? { ...event, ...base } : event))
      )
    } else {
      const id = `evt-${idRef.current++}`
      setEvents((prev) => [...prev, { id, ...base }])
    }
    setHidden((prev) => {
      if (!prev.has(draft.calendarId)) return prev
      const next = new Set(prev)
      next.delete(draft.calendarId)
      return next
    })
    setError(null)
    setSheet(null)
  }, [sheet, findLockedConflict, calendarById])

  const deleteDraft = useCallback(() => {
    const id = sheet?.draft.id
    if (!id) return
    setEvents((prev) => prev.filter((event) => event.id !== id))
    toast.success("Event deleted.")
    setSheet(null)
  }, [sheet])

  const renderEvent = useCallback(
    ({
      occurrence,
      segment,
      view,
    }: EventCalendarRenderEventProps<EventData>) => {
      const event = occurrence.event
      const attendees = event.data?.attendees ?? []
      const isBar =
        occurrence.allDay ||
        occurrence.end.getTime() - occurrence.start.getTime() >
          24 * 60 * 60 * 1000
      const timedBlock =
        !isBar &&
        (view === "week" ||
          view === "day" ||
          view === "days" ||
          view === "resource")
      const stacked =
        timedBlock && (segment.endMin ?? 0) - (segment.startMin ?? 0) >= 45
      return (
        <>
          {!timedBlock && (
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full bg-(--ec-event-color)"
            />
          )}
          {occurrence.isRecurring && (
            <RepeatIcon className="size-2.5 shrink-0 opacity-70" aria-hidden="true" />
          )}
          <span
            className={cn(
              "font-medium",
              stacked ? EVENT_CALENDAR_FADE_TRUNCATE : "truncate"
            )}
          >
            {event.title}
          </span>
          {!occurrence.allDay &&
            segment.isStart &&
            (view === "month" ? (
              <span className="text-muted-foreground shrink-0 text-xs">
                {format(occurrence.start, "h:mm a")}
              </span>
            ) : (
              <span
                className={cn(
                  "text-muted-foreground hidden @[8rem]:inline",
                  stacked ? EVENT_CALENDAR_FADE_TRUNCATE : "truncate"
                )}
              >
                {format(occurrence.start, "h:mm a")} -{" "}
                {format(occurrence.end, "h:mm a")}
              </span>
            ))}
          {/* Stacked attendee avatars on chips with room (meetings read
              distinct from solo events). */}
          {attendees.length > 0 && segment.isStart && (
            <span
              className={cn(
                "hidden shrink-0 @[9rem]:flex",
                view === "day"
                  ? "mt-0.5"
                  : stacked
                    ? "absolute end-1 top-1"
                    : "ms-auto"
              )}
            >
              <AttendeeStack ids={attendees} max={3} size="size-4" />
            </span>
          )}
        </>
      )
    },
    []
  )

  const renderAgendaEvent = useCallback(
    ({ occurrence }: EventCalendarRenderEventProps<EventData>) => {
      const event = occurrence.event
      const attendees = event.data?.attendees ?? []
      const location = event.data?.location
      return (
        <>
          <span className="text-muted-foreground w-40 shrink-0 truncate tabular-nums">
            {occurrence.allDay
              ? "All day"
              : `${format(occurrence.start, "h:mm a")} - ${format(occurrence.end, "h:mm a")}`}
          </span>
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-(--ec-event-color)"
          />
          <span className="truncate text-sm font-medium">{event.title}</span>
          {occurrence.isRecurring && (
            <RepeatIcon className="text-muted-foreground size-2.5 shrink-0" aria-hidden="true" />
          )}
          {location && (
            <span className="text-muted-foreground hidden min-w-0 items-center gap-1 text-xs @[32rem]:flex">
              <MapPinIcon className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{location}</span>
            </span>
          )}
          {attendees.length > 0 && (
            <span className="ms-auto hidden shrink-0 @[26rem]:flex">
              <AttendeeStack ids={attendees} max={4} size="size-5" />
            </span>
          )}
        </>
      )
    },
    []
  )

  return (
    <div className="bg-background flex h-svh w-full min-w-0 flex-col p-4">
      <Card className="flex min-h-0 flex-1 flex-row gap-0 overflow-hidden p-0!">
        <CalendarRail
          className="hidden w-80 shrink-0 flex-col border-e lg:flex"
          date={date}
          onDateChange={setDate}
          events={visibleEvents}
          calendars={calendars}
          hidden={hidden}
          onToggleCalendar={toggleCalendar}
          onNewCalendar={openCreateCalendar}
          onEditCalendar={openEditCalendar}
          onDeleteCalendar={requestDeleteCalendar}
          onOpenOccurrence={openView}
        />
        <EventCalendar
          events={visibleEvents}
          onEventsChange={handleEventsChange}
          date={date}
          onDateChange={setDate}
          defaultView="week"
          weekStartsOn={WEEK_STARTS_ON}
          views={["month", "week", "day", "agenda"]}
          navButtonSize="default"
          nowIndicator
          scrollToHour={7}
          snapDuration={15}
          scrollMode="contained"
          scrollbars="custom"
          showDayAddButton
          offDays={{ dates: [HOLIDAY] }}
          onEventClick={openView}
          onSlotClick={(slot: EventCalendarSlotInfo) =>
            openCreate(slot.date, slot.allDay, slot.end, slot.resourceId)
          }
          onSelectSlot={(slot: EventCalendarSlotDraft) =>
            openCreate(slot.start, slot.allDay, slot.end, slot.resourceId)
          }
          onEventUpdate={handleEventUpdate}
          onDragBlocked={handleDragBlocked}
          canDropEvent={canDropEvent}
          renderEvent={renderEvent}
          renderAgendaEvent={renderAgendaEvent}
          className="min-w-0 flex-1"
        >
          {/* The primitive's EventCalendarNav already carries px-2 py-2, so the
              row only needs matching right padding (the nav's px-2 aligns Today
              with the grid's weekday labels). */}
          <div className="flex flex-wrap items-center gap-x-2 pe-2">
            <EventCalendarNav
              className="min-w-0 flex-1 flex-nowrap"
              showViewSwitcher
            />
            <EventCalendarToolbar className="gap-2 max-sm:w-full max-sm:pb-2">
              {/* The rail owns the calendars list at lg+, so this menu is only
                  the mobile host for filtering and calendar CRUD. */}
              <div className="lg:hidden">
                <CalendarsMenu
                  calendars={calendars}
                  hidden={hidden}
                  onToggle={toggleCalendar}
                  onNewCalendar={openCreateCalendar}
                  onEditCalendar={openEditCalendar}
                  onDeleteCalendar={requestDeleteCalendar}
                />
              </div>
              <Button onClick={() => openCreate(quickAddStart(date), false)}>
                <PlusIcon className="size-4" aria-hidden="true" />
                New event
              </Button>
            </EventCalendarToolbar>
          </div>
          <EventCalendarContent />
        </EventCalendar>
      </Card>

      <EventSheet
        state={sheet}
        error={error}
        calendars={calendars}
        onOpenChange={closeSheet}
        onDraftChange={updateDraft}
        onEdit={startEdit}
        onSave={saveDraft}
        onDelete={deleteDraft}
      />

      <CalendarDialog
        state={calendarDialog}
        onOpenChange={(open) => !open && setCalendarDialog(null)}
        onSubmit={submitCalendar}
      />

      <AlertDialog
        open={calendarToDelete !== null}
        onOpenChange={(open) => !open && setCalendarToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {calendarToDelete?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the calendar and its events. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={confirmDeleteCalendar}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}