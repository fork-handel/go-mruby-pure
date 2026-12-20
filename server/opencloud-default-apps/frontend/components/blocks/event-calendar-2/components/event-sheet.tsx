import { Badge } from "@/components/reui/badge"
import { cn } from "@/lib/utils"
import { format } from "date-fns"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { CalendarCategory } from "./data"
import {
  AttendeeStack,
  CalendarDot,
  CalendarSelect,
  DateField,
  GuestsCombobox,
  TimeSelect,
} from "./event-fields"
import { XIcon, ClockIcon, CalendarIcon, MapPinIcon, UsersIcon, FileTextIcon, Trash2Icon, PencilIcon, InfoIcon } from "lucide-react"

export const EVENT_FORM_ID = "event-calendar-form"

export interface EventDraft {
  id?: string
  title: string
  description: string
  location: string
  calendarId: string
  attendees: string[]
  date: string
  dateEnd: string
  start: string
  end: string
  allDay: boolean
  readOnly?: boolean
  recurrenceLabel?: string
}

export type EventSheetMode = "view" | "edit" | "create"

export interface EventSheetState {
  mode: EventSheetMode
  draft: EventDraft
}

interface EventSheetProps {
  state: EventSheetState | null
  error: string | null
  calendars: CalendarCategory[]
  onOpenChange: (open: boolean) => void
  onDraftChange: (draft: EventDraft) => void
  onEdit: () => void
  onSave: () => void
  onDelete: () => void
}

const toDate = (day: string, time: string) => new Date(`${day}T${time}:00`)

function Dot() {
  return (
    <span
      aria-hidden="true"
      className="bg-muted-foreground/40 size-1 shrink-0 rounded-full"
    />
  )
}

function whenParts(draft: EventDraft): { date: string; time: string | null } {
  const start = toDate(draft.date, draft.allDay ? "00:00" : draft.start)
  const sameDay = draft.date === draft.dateEnd
  if (draft.allDay) {
    return {
      date: sameDay
        ? format(start, "EEEE, MMMM d")
        : `${format(start, "MMM d")} - ${format(toDate(draft.dateEnd, "00:00"), "MMM d")}`,
      time: null,
    }
  }
  const end = toDate(draft.dateEnd, draft.end)
  if (!sameDay) {
    return {
      date: `${format(start, "MMM d, h:mm a")} - ${format(end, "MMM d, h:mm a")}`,
      time: null,
    }
  }
  return {
    date: format(start, "EEEE, MMMM d"),
    time: `${format(start, "h:mm a")} - ${format(end, "h:mm a")}`,
  }
}

function allDayDays(draft: EventDraft): number {
  const start = new Date(`${draft.date}T00:00:00`)
  const end = new Date(`${draft.dateEnd}T00:00:00`)
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1
}

function durationLabel(draft: EventDraft): string {
  const start = toDate(draft.date, draft.start)
  const end = toDate(draft.dateEnd, draft.end)
  const mins = Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / 60_000)
  )
  const hours = Math.floor(mins / 60)
  const rest = mins % 60
  if (hours && rest) return `${hours}h ${rest}m`
  if (hours) return `${hours}h`
  return `${rest}m`
}

function WhenDetail({ draft }: { draft: EventDraft }) {
  const parts = whenParts(draft)
  const days = draft.allDay ? allDayDays(draft) : 0
  return (
    <>
      <div className="text-foreground flex flex-wrap items-center gap-x-1.5">
        <span>{parts.date}</span>
        {parts.time && (
          <>
            <Dot />
            <span>{parts.time}</span>
          </>
        )}
      </div>
      <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-1.5 text-xs">
        <span>{draft.allDay ? "All day" : durationLabel(draft)}</span>
        {draft.allDay && days > 1 && (
          <>
            <Dot />
            <span>{days} days</span>
          </>
        )}
        {draft.recurrenceLabel && (
          <>
            <Dot />
            <span>{draft.recurrenceLabel}</span>
          </>
        )}
      </div>
    </>
  )
}

export function EventSheet({
  state,
  error,
  calendars,
  onOpenChange,
  onDraftChange,
  onEdit,
  onSave,
  onDelete,
}: EventSheetProps) {
  const isForm = state?.mode === "edit" || state?.mode === "create"
  return (
    <Sheet open={state !== null} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        initialFocus={false}
        className="inset-y-4 right-4 left-auto flex h-[calc(100svh-2rem)] w-[min(30rem,calc(100vw-2rem))] max-w-none flex-col gap-0 overflow-hidden rounded-xl p-0 outline-none"
      >
        {state &&
          (isForm ? (
            <EventForm
              draft={state.draft}
              mode={state.mode as "edit" | "create"}
              error={error}
              calendars={calendars}
              onChange={onDraftChange}
              onSave={onSave}
              onDelete={onDelete}
              onClose={() => onOpenChange(false)}
            />
          ) : (
            <EventView
              draft={state.draft}
              calendars={calendars}
              onEdit={onEdit}
              onDelete={onDelete}
              onClose={() => onOpenChange(false)}
            />
          ))}
      </SheetContent>
    </Sheet>
  )
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className="-me-1 shrink-0"
      onClick={onClose}
    >
      <XIcon className="size-4" aria-hidden="true" />
      <span className="sr-only">Close</span>
    </Button>
  )
}

function DetailRow({
  icon,
  children,
}: {
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="text-muted-foreground flex size-4 shrink-0 items-center justify-center [&_svg]:size-4"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1 text-sm">{children}</div>
    </div>
  )
}

function EventView({
  draft,
  calendars,
  onEdit,
  onDelete,
  onClose,
}: {
  draft: EventDraft
  calendars: CalendarCategory[]
  onEdit: () => void
  onDelete: () => void
  onClose: () => void
}) {
  const owner = calendars.find((entry) => entry.id === draft.calendarId)
  const attendees = draft.attendees ?? []
  return (
    <>
      {/* Header: title + status badges share one line. The calendar color is
          shown in the Calendar detail row below, not repeated here. */}
      <div className="flex shrink-0 items-center gap-2.5 border-b px-5 py-3">
        <SheetTitle className="min-w-0 shrink truncate text-lg leading-tight font-semibold">
          {draft.title}
        </SheetTitle>
        <SheetDescription className="sr-only">Event details.</SheetDescription>
        {draft.allDay && (
          <Badge variant="outline" className="shrink-0">
            All day
          </Badge>
        )}
        {draft.readOnly && (
          <Badge variant="warning-light" className="shrink-0">
            Locked
          </Badge>
        )}
        {/* spacer keeps the badges next to the title and the close at the edge */}
        <div aria-hidden="true" className="flex-1" />
        <CloseButton onClose={onClose} />
      </div>

      {/* Details */}
      <div className="min-h-0 flex-1">
        <ScrollArea className="h-full">
          <div className="flex flex-col gap-4 px-5 py-5">
            <DetailRow
              icon={
                <ClockIcon
                />
              }
            >
              <WhenDetail draft={draft} />
            </DetailRow>

            {owner && (
              <DetailRow
                icon={
                  <CalendarIcon
                  />
                }
              >
                <div className="flex items-center gap-2">
                  <CalendarDot color={owner.color} />
                  <span className="text-foreground truncate">{owner.name}</span>
                </div>
              </DetailRow>
            )}

            {draft.location && (
              <DetailRow
                icon={
                  <MapPinIcon
                  />
                }
              >
                <p className="text-foreground">{draft.location}</p>
              </DetailRow>
            )}

            {attendees.length > 0 && (
              <DetailRow
                icon={
                  <UsersIcon
                  />
                }
              >
                <div className="flex items-center gap-2">
                  <AttendeeStack ids={attendees} />
                  <span className="text-muted-foreground text-xs">
                    {attendees.length} guest{attendees.length > 1 ? "s" : ""}
                  </span>
                </div>
              </DetailRow>
            )}

            {draft.description && (
              <DetailRow
                icon={
                  <FileTextIcon
                  />
                }
              >
                <p className="text-foreground leading-relaxed whitespace-pre-line">
                  {draft.description}
                </p>
              </DetailRow>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Actions */}
      <div className="bg-muted flex shrink-0 items-center gap-2 border-t px-5 py-3">
        {draft.readOnly ? (
          <Button
            type="button"
            variant="outline"
            className="ms-auto"
            onClick={onClose}
          >
            Close
          </Button>
        ) : (
          <>
            <DeleteConfirm onDelete={onDelete}>
              <Button type="button" variant="outline" className="me-auto">
                <Trash2Icon className="size-4" aria-hidden="true" />
                Delete
              </Button>
            </DeleteConfirm>
            <Button type="button" onClick={onEdit}>
              <PencilIcon className="size-4" aria-hidden="true" />
              Edit
            </Button>
          </>
        )}
      </div>
    </>
  )
}

function EventForm({
  draft,
  mode,
  error,
  calendars,
  onChange,
  onSave,
  onDelete,
  onClose,
}: {
  draft: EventDraft
  mode: "edit" | "create"
  error: string | null
  calendars: CalendarCategory[]
  onChange: (draft: EventDraft) => void
  onSave: () => void
  onDelete: () => void
  onClose: () => void
}) {
  const patch = (partial: Partial<EventDraft>) =>
    onChange({ ...draft, ...partial })
  return (
    <TooltipProvider>
      {/* Header */}
      <div className="flex shrink-0 items-center gap-3 border-b px-5 py-3">
        <SheetTitle className="flex-1 text-base font-semibold">
          {mode === "edit" ? "Edit event" : "New event"}
        </SheetTitle>
        <SheetDescription className="sr-only">
          {mode === "edit"
            ? "Update this event's details."
            : "Add a new event to your calendar."}
        </SheetDescription>
        <CloseButton onClose={onClose} />
      </div>

      {/* Form body */}
      <div className="min-h-0 flex-1">
        <ScrollArea className="h-full">
          <form
            id={EVENT_FORM_ID}
            className="flex flex-col gap-5 px-5 py-5"
            onSubmit={(event) => {
              event.preventDefault()
              onSave()
            }}
          >
            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-title">Title</FieldLabel>
              <Input
                id="event-title"
                value={draft.title}
                onChange={(event) => patch({ title: event.target.value })}
                placeholder="Add title"
                autoComplete="off"
              />
            </Field>

            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-calendar">Calendar</FieldLabel>
              <CalendarSelect
                id="event-calendar"
                value={draft.calendarId}
                calendars={calendars}
                onChange={(calendarId) => patch({ calendarId })}
              />
            </Field>

            <Field orientation="horizontal">
              <FieldLabel
                htmlFor="event-all-day"
                className="flex items-center gap-1.5"
              >
                All day
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <span
                        tabIndex={0}
                        aria-label="About all-day events"
                        className="text-muted-foreground/70 hover:text-muted-foreground focus-visible:ring-ring inline-flex cursor-help rounded-full outline-none focus-visible:ring-2"
                      />
                    }
                  >
                    <InfoIcon className="size-3.5" aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-56">
                    All-day events span whole days. They show in the all-day row
                    and as bars across the month view.
                  </TooltipContent>
                </Tooltip>
              </FieldLabel>
              <Switch
                id="event-all-day"
                checked={draft.allDay}
                onCheckedChange={(checked: boolean) =>
                  patch({ allDay: checked })
                }
              />
            </Field>

            <div className="flex gap-3">
              <Field className="min-w-0 flex-1 gap-1.5">
                <FieldLabel htmlFor="event-start-date">Starts</FieldLabel>
                <DateField
                  id="event-start-date"
                  value={draft.date}
                  onSelect={(date) =>
                    patch({
                      date,
                      dateEnd: draft.dateEnd < date ? date : draft.dateEnd,
                    })
                  }
                />
              </Field>
              <Field className="min-w-0 flex-1 gap-1.5">
                <FieldLabel htmlFor="event-end-date">Ends</FieldLabel>
                <DateField
                  id="event-end-date"
                  value={draft.dateEnd}
                  onSelect={(dateEnd) => patch({ dateEnd })}
                />
              </Field>
            </div>

            {!draft.allDay && (
              <div className="flex gap-3">
                <Field className="min-w-0 flex-1 gap-1.5">
                  <FieldLabel htmlFor="event-start-time">From</FieldLabel>
                  <TimeSelect
                    id="event-start-time"
                    value={draft.start}
                    onChange={(start) => patch({ start })}
                  />
                </Field>
                <Field className="min-w-0 flex-1 gap-1.5">
                  <FieldLabel htmlFor="event-end-time">To</FieldLabel>
                  <TimeSelect
                    id="event-end-time"
                    value={draft.end}
                    onChange={(end) => patch({ end })}
                  />
                </Field>
              </div>
            )}

            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-location">Location</FieldLabel>
              <Input
                id="event-location"
                value={draft.location}
                onChange={(event) => patch({ location: event.target.value })}
                placeholder="Add a room or link"
                autoComplete="off"
              />
            </Field>

            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-guests">Guests</FieldLabel>
              <GuestsCombobox
                id="event-guests"
                value={draft.attendees}
                onChange={(attendees) => patch({ attendees })}
              />
            </Field>

            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-description">Description</FieldLabel>
              <Textarea
                id="event-description"
                value={draft.description}
                onChange={(event) => patch({ description: event.target.value })}
                placeholder="Add notes or an agenda"
                rows={3}
              />
            </Field>

            {error && (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            )}
          </form>
        </ScrollArea>
      </div>

      {/* Actions */}
      <div className="bg-muted flex shrink-0 items-center gap-2 border-t px-5 py-3">
        {mode === "edit" && (
          <DeleteConfirm onDelete={onDelete}>
            <Button type="button" variant="outline" className="me-auto">
              <Trash2Icon className="size-4" aria-hidden="true" />
              Delete
            </Button>
          </DeleteConfirm>
        )}
        <Button
          type="button"
          variant="outline"
          className={cn(mode === "create" && "ms-auto")}
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button type="submit" form={EVENT_FORM_ID}>
          {mode === "edit" ? "Save" : "Create event"}
        </Button>
      </div>
    </TooltipProvider>
  )
}

function DeleteConfirm({
  onDelete,
  children,
}: {
  onDelete: () => void
  children: React.ReactNode
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={children as React.ReactElement} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete event?</AlertDialogTitle>
          <AlertDialogDescription>
            This event will be removed from the calendar. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onDelete}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}