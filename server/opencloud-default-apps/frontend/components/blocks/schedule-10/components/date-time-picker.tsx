import { useEffect, useState } from "react"
import { cn } from "cn"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  MONTHS,
  NOW,
  TIME_SLOTS,
  YEARS,
  type DateTimePickerProps,
} from "./data"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

export function DateTimePicker({
  selected,
  onSelect,
  selectedTime,
  onTimeSelect,
}: DateTimePickerProps) {
  const [month, setMonth] = useState<Date>(selected ?? NOW)

  const [todayWeekdayName, setTodayWeekdayName] = useState("")
  useEffect(() => {
    setTodayWeekdayName(
      NOW.toLocaleString("en-US", { weekday: "short" }).toUpperCase()
    )
  }, [])

  const stepMonth = (delta: number) =>
    setMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1))

  const handleMonthSelect = (value: string | null) => {
    if (!value) return
    const i = MONTHS.indexOf(value)
    if (i >= 0) setMonth(new Date(month.getFullYear(), i, 1))
  }

  const handleYearSelect = (value: string | null) => {
    if (!value) return
    const y = parseInt(value, 10)
    if (!isNaN(y)) setMonth(new Date(y, month.getMonth(), 1))
  }

  return (
    <div className="flex flex-col lg:flex-row">
      <div className="p-5">
        <div className="flex flex-col items-center justify-center gap-4 select-none">
          {/* ── Custom header ── */}
          <div className="flex w-full grow items-center justify-between gap-1">
            {/* ── Previous month ── */}
            <Button
              variant="ghost"
              size="sm"
              className="size-7 shrink-0 p-0"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeftIcon className="size-3.5" aria-hidden="true" />
            </Button>

            {/* ── Month select ── */}
            <Select
              value={MONTHS[month.getMonth()]}
              onValueChange={handleMonthSelect}
            >
              <SelectTrigger size="sm" className="min-w-0 flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* ── Year select ── */}
            <Select
              value={String(month.getFullYear())}
              onValueChange={handleYearSelect}
            >
              <SelectTrigger size="sm" className="w-22 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {YEARS.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* ── Next month ── */}
            <Button
              variant="ghost"
              size="sm"
              className="size-7 shrink-0 p-0"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
            >
              <ChevronRightIcon className="size-3.5" aria-hidden="true" />
            </Button>
          </div>

          {/* ── Calendar ── */}
          <Calendar
            mode="single"
            selected={selected}
            onSelect={onSelect}
            month={month}
            onMonthChange={setMonth}
            showOutsideDays
            hideNavigation
            className="w-full bg-transparent p-0 md:[--cell-size:--spacing(10)]"
            formatters={{
              formatWeekdayName: (date) =>
                date
                  .toLocaleString("en-US", { weekday: "short" })
                  .toUpperCase(),
            }}
            classNames={{
              month_caption: "hidden",
              nav: "hidden",
              weekdays: "flex gap-1",
              weekday:
                "flex-1 flex items-center justify-center h-14 text-[0.65rem] font-medium text-muted-foreground",
              week: "flex gap-1 mt-1",
              day: "flex-1 aspect-square p-0",
              day_button: cn(
                "bg-muted/50 hover:bg-muted",
                " rounded-md   ",
                "data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground data-[selected-single=true]:hover:bg-primary data-[selected-single=true]:hover:text-primary-foreground!"
              ),
              outside: "opacity-60",
              disabled: "opacity-60",
              today: cn("bg-accent text-foreground", " rounded-md   "),
            }}
            components={{
              Weekday: ({
                children,
                className: cls,
                ...props
              }: React.ComponentPropsWithoutRef<"th">) => {
                const isToday =
                  todayWeekdayName !== "" && children === todayWeekdayName
                return (
                  <th
                    scope="col"
                    className={cn(
                      "flex h-6! flex-1 items-center justify-center rounded-md text-xs font-medium",
                      isToday
                        ? "bg-accent text-foreground!"
                        : "text-muted-foreground",
                      cls
                    )}
                    {...props}
                  >
                    {children}
                  </th>
                )
              },
            }}
          />
        </div>
      </div>

      {/* ── Time picker ── */}
      <div className="lg:border-border p-5 lg:w-[160px] lg:border-s">
        <p className="text-foreground pt-1.5 pb-6.5 text-sm font-semibold">
          {selected ? format(selected, "EEEE, d") : "Select a date"}
        </p>
        <div className="relative flex max-h-full">
          <ScrollArea
            className={cn(
              "-mr-3.5 max-h-[285px] grow pr-3.5",
              "**:data-[slot=scroll-area-thumb]:bg-foreground/15 **:data-[slot=scroll-area-thumb]:rounded-full",
              "**:data-[slot=scroll-area-viewport]:mask-t-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-start)))]",
              "**:data-[slot=scroll-area-viewport]:mask-b-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-end)))]",
              "**:data-[slot=scroll-area-viewport]:[--fade-size:1.5rem]"
            )}
          >
            <div className="grid gap-1.5">
              {TIME_SLOTS.map(({ time, available }) => (
                <Button
                  className="w-full"
                  disabled={!available}
                  key={time}
                  onClick={() => onTimeSelect(time)}
                  size="sm"
                  variant={selectedTime === time ? "default" : "outline"}
                >
                  {time}
                </Button>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}