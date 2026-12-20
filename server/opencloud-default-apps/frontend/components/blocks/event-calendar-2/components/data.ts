import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import {
  addDays,
  addMinutes,
  setHours,
  startOfDay,
  startOfWeek,
} from "date-fns"

export const ANCHOR = new Date("2026-07-08T12:00:00")

export const HOLIDAY = new Date("2026-07-16T00:00:00")

export const WEEK_STARTS_ON = 1

export interface CalendarCategory {
  id: string
  name: string
  color: string
}

export const CALENDARS: CalendarCategory[] = [
  { id: "work", name: "Work", color: "var(--color-blue-500)" },
  { id: "meetings", name: "Meetings", color: "var(--color-violet-500)" },
  { id: "focus", name: "Focus", color: "var(--color-amber-500)" },
  { id: "personal", name: "Personal", color: "var(--color-emerald-500)" },
  { id: "travel", name: "Travel", color: "var(--color-rose-500)" },
]

export const CALENDAR_BY_ID = new Map(CALENDARS.map((c) => [c.id, c]))

export const CALENDAR_COLOR_OPTIONS: { name: string; value: string }[] = [
  { name: "Blue", value: "var(--color-blue-500)" },
  { name: "Violet", value: "var(--color-violet-500)" },
  { name: "Amber", value: "var(--color-amber-500)" },
  { name: "Emerald", value: "var(--color-emerald-500)" },
  { name: "Rose", value: "var(--color-rose-500)" },
  { name: "Cyan", value: "var(--color-cyan-500)" },
  { name: "Orange", value: "var(--color-orange-500)" },
  { name: "Teal", value: "var(--color-teal-500)" },
  { name: "Pink", value: "var(--color-pink-500)" },
  { name: "Indigo", value: "var(--color-indigo-500)" },
  { name: "Sky", value: "var(--color-sky-500)" },
]

export interface Person {
  id: string
  name: string
  role: string
  image: string
  initials: string
}

export const PEOPLE: Person[] = [
  {
    id: "mira",
    name: "Mira Stone",
    image:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
    initials: "MS",
    role: "Product Lead",
  },
  {
    id: "leo",
    name: "Leo Grant",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
    initials: "LG",
    role: "Engineering",
  },
  {
    id: "nora",
    name: "Nora Vale",
    image:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=96&h=96&dpr=2&q=80",
    initials: "NV",
    role: "Design",
  },
  {
    id: "theo",
    name: "Theo Park",
    image:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=96&h=96&dpr=2&q=80",
    initials: "TP",
    role: "Program",
  },
  {
    id: "sana",
    name: "Sana Qureshi",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=96&h=96&dpr=2&q=80",
    initials: "SQ",
    role: "Marketing",
  },
]

export const PERSON_BY_ID = new Map(PEOPLE.map((p) => [p.id, p]))

export interface EventData {
  description?: string
  location?: string
  attendees?: string[]
}

export type AppEvent = CalendarEvent<EventData>

export function buildEvents(anchor: Date): AppEvent[] {
  const week = startOfWeek(startOfDay(anchor), { weekStartsOn: WEEK_STARTS_ON })
  const at = (dayOffset: number, hour: number, minute = 0) =>
    addMinutes(setHours(addDays(week, dayOffset), hour), minute)
  const day = (dayOffset: number) => addDays(week, dayOffset)

  const owned = (
    calendarId: string,
    event: Omit<AppEvent, "resourceId" | "color">
  ): AppEvent => ({
    ...event,
    resourceId: calendarId,
    color: CALENDAR_BY_ID.get(calendarId)!.color,
  })

  return [

    owned("meetings", {
      id: "weekly-planning",
      title: "Weekly planning",
      start: at(0, 9, 30),
      end: at(0, 10, 0),
      recurrence: { freq: "weekly", byWeekday: ["MO"], count: 3 },
      data: { location: "Zoom", attendees: ["leo", "nora"] },
    }),
    owned("work", {
      id: "design-review",
      title: "Design review",
      start: at(0, 14, 0),
      end: at(0, 15, 0),
      data: {
        location: "Zoom",
        description: "Walk through the onboarding flow mockups.",
        attendees: ["nora", "theo"],
      },
    }),

    owned("meetings", {
      id: "one-on-one",
      title: "1:1 with Leo",
      start: at(1, 11, 0),
      end: at(1, 11, 30),
      data: { location: "Room 2", attendees: ["leo"] },
    }),
    owned("focus", {
      id: "focus-block",
      title: "Focus block",
      start: at(1, 14, 0),
      end: at(1, 16, 0),
      readOnly: true,
      data: { description: "Heads-down time. Please do not schedule over." },
    }),

    owned("personal", {
      id: "lunch",
      title: "Lunch with Nora",
      start: at(2, 12, 30),
      end: at(2, 13, 30),
      data: { location: "Cafe Limon", attendees: ["nora"] },
    }),

    owned("meetings", {
      id: "interview",
      title: "Interview: System design",
      start: at(3, 10, 0),
      end: at(3, 10, 45),
      data: { location: "Room 3", description: "Candidate: Priya Nair" },
    }),
    owned("meetings", {
      id: "roadmap",
      title: "Roadmap review",
      start: at(3, 13, 0),
      end: at(3, 14, 30),
      data: {
        location: "Boardroom",
        description: "Lock the Q3 roadmap and owners.",
        attendees: ["leo", "nora", "sana"],
      },
    }),
    owned("meetings", {
      id: "client-call",
      title: "Client call: Northstar",
      start: at(3, 13, 30),
      end: at(3, 14, 0),
      data: { location: "Google Meet", attendees: ["mira"] },
    }),

    owned("travel", {
      id: "offsite",
      title: "Offsite",
      start: day(4),
      end: day(5),
      allDay: true,
      data: {
        location: "Lakehouse",
        description: "Annual planning offsite and team dinner.",
      },
    }),

    owned("personal", {
      id: "pto",
      title: "Time off",
      start: day(-5),
      end: day(-2),
      allDay: true,
    }),
    owned("work", {
      id: "quarterly",
      title: "Quarterly planning",
      start: at(8, 13, 0),
      end: at(8, 14, 30),
      data: {
        location: "Boardroom",
        attendees: ["leo", "nora", "sana"],
      },
    }),
    owned("meetings", {
      id: "monthly-review",
      title: "Monthly review",
      start: at(15, 10, 0),
      end: at(15, 11, 0),
      data: {
        location: "Boardroom",
        attendees: ["leo", "nora", "theo", "sana"],
      },
    }),
    owned("work", {
      id: "release",
      title: "Release day",
      start: day(17),
      end: day(18),
      allDay: true,
      data: { description: "Coordinated GA rollout." },
    }),
  ]
}