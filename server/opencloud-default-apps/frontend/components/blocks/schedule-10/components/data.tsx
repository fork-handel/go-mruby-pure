import { type ReactNode } from "react"
import { SunIcon, ClockIcon, CalendarIcon, CalendarPlusIcon, XIcon } from "lucide-react"

// ── Types ──

export type Shortcut = {
  id: string
  label: string
  sublabel: string
  resolve: (from: Date) => Date
  icon: ReactNode
}

export type DateTimePickerProps = {
  selected: Date | undefined
  onSelect: (date: Date | undefined) => void
  selectedTime: string | null
  onTimeSelect: (time: string) => void
}

// ── Helpers ──

function addDays(d: Date, n: number): Date {
  const out = new Date(d)
  out.setDate(out.getDate() + n)
  return out
}

function nextWeekday(d: Date, weekday: number): Date {
  const diff = (weekday + 7 - d.getDay()) % 7 || 7
  return addDays(d, diff)
}

function formatWeekday(d: Date): string {
  return d.toLocaleString("en-US", { weekday: "long" })
}

function formatDateShort(d: Date): string {
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  })
}

// ── Data ──

// Fixed reference "now" so the demo renders deterministically.
export const NOW = new Date("2026-06-30T12:00:00")

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

export const CURRENT_YEAR = NOW.getFullYear()
export const YEARS = Array.from({ length: 21 }, (_, i) => CURRENT_YEAR - 10 + i)

export const TIME_SLOTS = (() => {
  const slots: { time: string; available: boolean }[] = []
  for (let h = 8; h <= 20; h++) {
    for (const m of [0, 30]) {
      if (h === 20 && m === 30) break
      const value = `${h.toString().padStart(2, "0")}:${m === 0 ? "00" : "30"}`
      const available = !(h === 12 && m === 0) && !(h === 12 && m === 30)
      slots.push({ time: value, available })
    }
  }
  return slots
})()

export function buildShortcuts(today: Date): Shortcut[] {
  const tomorrow = addDays(today, 1)
  const laterThisWeek = nextWeekday(today, 4)
  const nextMon = nextWeekday(today, 1)

  return [
    {
      id: "today",
      label: "Today",
      sublabel: formatWeekday(today),
      resolve: () => today,
      icon: (
        <SunIcon className="text-primary" aria-hidden="true" />
      ),
    },
    {
      id: "tomorrow",
      label: "Tomorrow",
      sublabel: formatWeekday(tomorrow),
      resolve: () => tomorrow,
      icon: (
        <ClockIcon className="text-warning" aria-hidden="true" />
      ),
    },
    {
      id: "later-this-week",
      label: "Later this week",
      sublabel: formatWeekday(laterThisWeek),
      resolve: () => laterThisWeek,
      icon: (
        <CalendarIcon className="text-success" aria-hidden="true" />
      ),
    },
    {
      id: "next-week",
      label: "Next week",
      sublabel: formatDateShort(nextMon),
      resolve: () => nextMon,
      icon: (
        <CalendarPlusIcon className="text-info" aria-hidden="true" />
      ),
    },
    {
      id: "no-date",
      label: "No date",
      sublabel: "Remove deadline",
      resolve: () => today,
      icon: (
        <XIcon className="text-destructive" aria-hidden="true" />
      ),
    },
  ]
}