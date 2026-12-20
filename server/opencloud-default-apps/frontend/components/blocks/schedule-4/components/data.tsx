import { type ReactNode } from "react"
import { LayoutDashboardIcon, VideoIcon, ClockIcon, GlobeIcon } from "lucide-react"


export type Consultant = {
  id: string
  name: string
  role: string
  avatar: string
}

export type SessionInfo = {
  title: string
  duration: number
  platform: string
}

export type DaySlot = {
  time: string
  available: boolean
  spotsLeft: number
}

export type DaySchedule = {
  consultant: Consultant
  session: SessionInfo
  slots: DaySlot[]
}

export type BookingCalendarProps = {
  selected: Date
  onSelect: (date: Date | undefined) => void
  availableDates: Set<string>
}

export type MeetingDetail = {
  key: string
  icon: ReactNode
  getValue: (s: DaySchedule, tz: string) => string
}


const CONSULTANTS: Consultant[] = [
  {
    id: "c1",
    name: "Sarah Chen",
    role: "Lead Product Designer",
    avatar:
      "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
  },
  {
    id: "c2",
    name: "Michael Torres",
    role: "Engineering Manager",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=96&h=96&dpr=2&q=80",
  },
  {
    id: "c3",
    name: "Emma Wilson",
    role: "UX Researcher",
    avatar:
      "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
  },
  {
    id: "c4",
    name: "James Park",
    role: "Solutions Architect",
    avatar:
      "https://images.unsplash.com/photo-1463453091185-61582044d556?w=96&h=96&dpr=2&q=80",
  },
  {
    id: "c5",
    name: "Olivia Nguyen",
    role: "Product Manager",
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=96&h=96&dpr=2&q=80",
  },
]


const SESSIONS: SessionInfo[] = [
  { title: "Strategy Session", duration: 60, platform: "Zoom" },
  { title: "Design Review", duration: 45, platform: "Figma" },
  { title: "Technical Consultation", duration: 30, platform: "Google Meet" },
  { title: "Product Demo", duration: 45, platform: "Zoom" },
  { title: "Career Coaching", duration: 30, platform: "Google Meet" },
]


const BASE_TIMES = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
]


const DEMO_TODAY_ISO = "2026-06-15"
export const DEMO_REFERENCE_DATE = new Date(`${DEMO_TODAY_ISO}T00:00:00`)


function hash(n: number): number {
  let x = n
  x = ((x >> 16) ^ x) * 0x45d9f3b
  x = ((x >> 16) ^ x) * 0x45d9f3b
  x = (x >> 16) ^ x
  return Math.abs(x)
}

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function dateSeed(date: Date): number {
  return (
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
  )
}


function isToday(date: Date): boolean {
  return (
    date.getFullYear() === DEMO_REFERENCE_DATE.getFullYear() &&
    date.getMonth() === DEMO_REFERENCE_DATE.getMonth() &&
    date.getDate() === DEMO_REFERENCE_DATE.getDate()
  )
}

export function getScheduleForDate(date: Date): DaySchedule | null {
  const dow = date.getDay()
  const today = isToday(date)

  if (!today && (dow === 0 || dow === 6)) return null

  const seed = dateSeed(date)
  const h = hash(seed)

  if (!today && h % 10 < 2) return null

  const consultant = CONSULTANTS[h % CONSULTANTS.length]
  const session = SESSIONS[(h + (dow || 1)) % SESSIONS.length]

  const slots: DaySlot[] = BASE_TIMES.map((time, i) => {
    const slotHash = hash(seed * 37 + i * 13)
    const available = today ? i % 3 !== 0 : slotHash % 10 > 2
    const spotsLeft = available ? 1 + (slotHash % 4) : 0
    return { time, available, spotsLeft }
  })

  return { consultant, session, slots }
}


function hasAvailability(date: Date): boolean {
  const dow = date.getDay()
  if (dow === 0 || dow === 6) return false
  return hash(dateSeed(date)) % 10 >= 2
}

function buildAvailableDates(): Set<string> {
  const set = new Set<string>()
  const start = DEMO_REFERENCE_DATE

  set.add(toDateKey(start))

  for (let i = 0; i < 365; i++) {
    const d = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + i
    )
    if (hasAvailability(d)) {
      set.add(toDateKey(d))
    }
  }

  return set
}

export const AVAILABLE_DATES = buildAvailableDates()

export function getInitialDate(): { date: Date; schedule: DaySchedule } {
  const start = DEMO_REFERENCE_DATE
  for (let i = 0; i < 14; i++) {
    const d = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + i
    )
    const s = getScheduleForDate(d)
    if (s) return { date: d, schedule: s }
  }
  return { date: start, schedule: getScheduleForDate(start)! }
}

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


export const MEETING_DETAILS: MeetingDetail[] = [
  {
    key: "title",
    icon: (
      <LayoutDashboardIcon aria-hidden="true" />
    ),
    getValue: (s) => s.session.title,
  },
  {
    key: "platform",
    icon: (
      <VideoIcon aria-hidden="true" />
    ),
    getValue: (s) => s.session.platform,
  },
  {
    key: "duration",
    icon: (
      <ClockIcon aria-hidden="true" />
    ),
    getValue: (s) => `${s.session.duration} minutes`,
  },
  {
    key: "timezone",
    icon: (
      <GlobeIcon aria-hidden="true" />
    ),
    getValue: (_s, tz) => tz,
  },
]


export function getTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    const offset = DEMO_REFERENCE_DATE.toLocaleTimeString("en-US", {
      timeZoneName: "short",
    })
      .split(" ")
      .pop()
    return `${tz.replace("_", " ")} (${offset})`
  } catch {
    return "UTC"
  }
}

export function formatConfirmation(date: Date, time: string): string {
  const dateLabel = date.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
  const [hStr, mStr] = time.split(":")
  const h = parseInt(hStr, 10)
  const hour12 = h % 12 === 0 ? 12 : h % 12
  const meridiem = h < 12 ? "am" : "pm"
  return `${dateLabel} at ${hour12}:${mStr} ${meridiem}`
}