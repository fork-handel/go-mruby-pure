"use client"

import { useMemo, useState } from "react"
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Separator } from "@/components/ui/separator"

import { buildShortcuts, NOW } from "./data"
import { DateTimePicker } from "./date-time-picker"

function getTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, " ")
  } catch {
    return "UTC"
  }
}

export function Schedule() {
  const today = new Date(NOW)
  today.setHours(0, 0, 0, 0)

  const timezone = useMemo(() => getTimezone(), [])

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(today)
  const [selectedTime, setSelectedTime] = useState<string | null>("10:00")
  const [activeShortcut, setActiveShortcut] = useState<string | null>("today")

  const shortcuts = buildShortcuts(today)

  const handleShortcutSelect = (date: Date | undefined, id: string) => {
    setSelectedDate(date)
    setActiveShortcut(id)
  }

  const handleCalendarSelect = (date: Date | undefined) => {
    setSelectedDate(date)
    setActiveShortcut(null)
  }

  const handleCancel = () => {
    setSelectedDate(today)
    setSelectedTime("10:00")
    setActiveShortcut("today")
  }

  return (
    <Frame className="w-full max-w-lg">
      <FrameHeader className="px-2! py-1!">
        <FrameTitle>{timezone}</FrameTitle>
      </FrameHeader>

      <FramePanel className="flex flex-col p-0!">
        {/* ── Quick shortcuts ── */}
        <div className="flex flex-col gap-0.5 p-5">
          {shortcuts.map((shortcut) => {
            const isActive = activeShortcut === shortcut.id

            return (
              <Item
                key={shortcut.id}
                size="xs"
                className={cn(isActive && "bg-accent")}
                render={
                  <button
                    type="button"
                    onClick={() =>
                      handleShortcutSelect(
                        shortcut.id === "no-date"
                          ? undefined
                          : shortcut.resolve(today),
                        shortcut.id
                      )
                    }
                  />
                }
              >
                <ItemMedia
                  variant="icon"
                  className={cn(
                    "size-4",
                    "[&_svg:not([class*='size-'])]:size-4"
                  )}
                >
                  {shortcut.icon}
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{shortcut.label}</ItemTitle>
                </ItemContent>
                <ItemActions>
                  <span className="text-muted-foreground text-xs">
                    {shortcut.sublabel}
                  </span>
                </ItemActions>
              </Item>
            )
          })}
        </div>

        <Separator />

        {/* ── Calendar ── */}
        <DateTimePicker
          selected={selectedDate}
          onSelect={handleCalendarSelect}
          selectedTime={selectedTime}
          onTimeSelect={setSelectedTime}
        />

        <Separator />

        {/* ── Footer actions ── */}
        <div className="flex gap-5 px-5 py-2.5">
          <Button variant="outline" className="flex-1" onClick={handleCancel}>
            Cancel
          </Button>
          <Button className="flex-1">Apply</Button>
        </div>
      </FramePanel>
    </Frame>
  )
}