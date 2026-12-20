import { useMemo, useState } from "react"
import {
  Frame,
  FrameFooter,
  FramePanel,
} from "@/components/reui/frame"
import { cn } from "@/lib/utils"
import { format } from "date-fns"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Item,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { BookingCalendar } from "./booking-calendar"
import {
  AVAILABLE_DATES,
  formatConfirmation,
  getInitialDate,
  getScheduleForDate,
  getTimezone,
  MEETING_DETAILS,
} from "./data"
import { CalendarIcon, ClockIcon, CircleCheckIcon } from "lucide-react"

export function Schedule() {
  const timezone = useMemo(() => getTimezone(), [])

  const initial = useMemo(() => getInitialDate(), [])

  const [selectedDate, setSelectedDate] = useState<Date>(initial.date)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)

  const schedule = useMemo(
    () => getScheduleForDate(selectedDate),
    [selectedDate]
  )

  const canConfirm = Boolean(selectedTime)

  const handleConfirm = () => setConfirmed(true)

  const handleReset = () => {
    setSelectedDate(initial.date)
    setSelectedTime(null)
    setConfirmed(false)
  }

  return (
    <Frame className="w-full max-w-3xl overflow-hidden">
      <FramePanel className="divide-border flex divide-x p-0! max-lg:flex-col max-lg:divide-x-0 max-lg:divide-y">
        {/* ── Left - meeting info ── */}
        <div className="flex flex-1 shrink-0 flex-col gap-5 p-5 max-lg:w-full">
          {schedule ? (
            <>
              {/* ── Consultant Info ── */}
              <div className="flex flex-col items-center gap-2">
                <Avatar className="size-14!">
                  <AvatarImage
                    src={schedule.consultant.avatar}
                    alt={schedule.consultant.name}
                  />
                  <AvatarFallback className="size-14!">
                    {schedule.consultant.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <div className="flex items-center justify-center">
                    <span className="text-sm font-semibold">
                      {schedule.consultant.name}
                    </span>
                  </div>
                  <span className="text-muted-foreground text-xs">
                    {schedule.consultant.role}
                  </span>
                </div>
              </div>

              {/* ── Meeting Details ── */}
              <div className="flex flex-col gap-2.5">
                {MEETING_DETAILS.map((detail) => (
                  <Item key={detail.key} size="sm" className="min-h-0 p-0">
                    <ItemMedia
                      variant="icon"
                      className={cn(
                        "size-4",
                        "[&_svg]:text-muted-foreground [&_svg:not([class*='size-'])]:size-4"
                      )}
                    >
                      {detail.icon}
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle className="text-accent-foreground text-sm">
                        {detail.getValue(schedule, timezone)}
                      </ItemTitle>
                    </ItemContent>
                  </Item>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 pt-13 text-center">
              <Item
                render={<span />}
                className="bg-muted flex size-10 items-center justify-center rounded-full p-0"
              >
                <ItemMedia variant="icon" className="size-auto">
                  <CalendarIcon className="text-muted-foreground size-5" aria-hidden="true" />
                </ItemMedia>
              </Item>
              <div className="space-y-1">
                <p className="text-foreground text-sm font-medium">
                  Select a date
                </p>
                <p className="text-muted-foreground text-xs">
                  Pick a weekday to see the consultant
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ── Center + Right - calendar & time slots ── */}
        <div className="flex flex-wrap justify-center">
          {/* ── Booking Calendar ── */}
          <BookingCalendar
            selected={selectedDate}
            onSelect={(date) => {
              if (!date) return
              setSelectedDate(date)
              setSelectedTime(null)
              setConfirmed(false)
            }}
            availableDates={AVAILABLE_DATES}
          />

          {/* ── Time Slots ── */}
          <div className="border-border min-h-[395px] min-w-[150px] shrink-0 grow border-s p-5">
            {/* ── Date label ── */}
            <p className="text-foreground pt-1.5 text-sm font-semibold">
              {format(selectedDate, "EEEE, d")}
            </p>

            <div className="relative flex max-h-full">
              {schedule ? (
                <ScrollArea
                  className={cn(
                    "-mr-3.5 max-h-[300px] grow pt-3 pr-3.5",
                    "**:data-[slot=scroll-area-thumb]:bg-foreground/15 **:data-[slot=scroll-area-thumb]:rounded-full",
                    "**:data-[slot=scroll-area-viewport]:mask-t-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-start)))]",
                    "**:data-[slot=scroll-area-viewport]:mask-b-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-end)))]",
                    "**:data-[slot=scroll-area-viewport]:[--fade-size:1.5rem]"
                  )}
                >
                  <div className="grid gap-1.5">
                    {schedule.slots.map(({ time, available }) => (
                      <Button
                        key={time}
                        disabled={!available}
                        onClick={() => setSelectedTime(time)}
                        variant={selectedTime === time ? "default" : "outline"}
                      >
                        {time}
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 pt-6 text-center">
                  <Item
                    render={<span />}
                    className="bg-muted flex size-10 items-center justify-center rounded-full p-0"
                  >
                    <ItemMedia variant="icon" className="size-auto">
                      <ClockIcon className="text-muted-foreground size-5" aria-hidden="true" />
                    </ItemMedia>
                  </Item>
                  <div className="space-y-1">
                    <p className="text-muted-foreground text-xs">
                      No slots available
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </FramePanel>

      <FrameFooter className="flex flex-col items-center gap-3 px-2! py-1! md:flex-row">
        {/* ── Confirmation ── */}
        <div
          className={cn(
            "flex flex-1 gap-1.5",
            canConfirm ? "text-foreground" : "text-muted-foreground"
          )}
        >
          <CircleCheckIcon className={cn(
                                "size-3.5 shrink-0",
                                canConfirm ? "text-success" : "text-muted-foreground/50"
                              )} aria-hidden="true" />

          <span className="text-xs">
            {confirmed && selectedTime ? (
              <>
                Session booked for{" "}
                <strong className="font-semibold">
                  {formatConfirmation(selectedDate, selectedTime)}
                </strong>
                {schedule && <> with {schedule.consultant.name}</>}
              </>
            ) : canConfirm ? (
              "Ready to confirm. Click below to book"
            ) : (
              "Select a date and time to continue"
            )}
          </span>
        </div>

        {/* ── Actions ── */}
        <div className="flex justify-center gap-2">
          {selectedTime && (
            <Button variant="outline" onClick={handleReset}>
              Reset
            </Button>
          )}
          <Button disabled={!canConfirm || confirmed} onClick={handleConfirm}>
            {confirmed ? "Booked" : "Confirm booking"}
          </Button>
        </div>
      </FrameFooter>
    </Frame>
  )
}