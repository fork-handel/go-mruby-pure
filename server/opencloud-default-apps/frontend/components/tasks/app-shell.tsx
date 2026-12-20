"use client"

import {
  CalendarClock,
  CheckCheck,
  Inbox,
  Pin,
  Repeat2,
  Sun,
  Tag,
  Tags,
} from "lucide-react"
import { useEffect } from "react"
import type { ReactNode } from "react"
import { router, usePage } from "@inertiajs/react"

import { AppShell as Shell, type NavGroup } from "@/components/app-shell"

const APPID = "tasks"

// The sidebar's filter entries are app chrome, not records: Planify's
// Objects.Filters are fixed views over the task set, so they are a constant here
// rather than something the backend lists.
const GROUPS: readonly NavGroup[] = [
  {
    items: [
      { href: "/inbox", label: "Inbox", icon: Inbox },
      { href: "/today", label: "Today", icon: Sun },
      { href: "/scheduled", label: "Scheduled", icon: CalendarClock },
      { href: "/labels", label: "Labels", icon: Tags },
      { href: "/pinboard", label: "Pinboard", icon: Pin },
    ],
  },
  {
    label: "More",
    items: [
      { href: "/all-items", label: "All tasks", icon: Tag },
      { href: "/repeating", label: "Repeating", icon: Repeat2 },
      { href: "/completed", label: "Completed", icon: CheckCheck },
    ],
  },
]

/**
 * The same entries for a host to render. Its sidebar is one ordered list with
 * no groups, so "More" flattens and `priority` carries the order instead --
 * the only fidelity lost between the two.
 *
 * The icons are lucide names because the host's catalogue is the lucide
 * glyphmap, the same set the components above come from.
 */
const CONTRIBUTED: readonly { view: string; label: string; icon: string }[] = [
  { view: "inbox", label: "Inbox", icon: "inbox" },
  { view: "today", label: "Today", icon: "sun" },
  { view: "scheduled", label: "Scheduled", icon: "calendar-clock" },
  { view: "labels", label: "Labels", icon: "tags" },
  { view: "pinboard", label: "Pinboard", icon: "pin" },
  { view: "all-items", label: "All tasks", icon: "tag" },
  { view: "repeating", label: "Repeating", icon: "repeat-2" },
  { view: "completed", label: "Completed", icon: "check-check" },
]

const NEW_TASK = "new-task"

export function AppShell({ children }: { children?: ReactNode }) {
  const { base, url } = usePage<{ base: string; url?: string }>().props

  // Which entry is current. Pressing a contributed entry is a message, not a
  // navigation, so the host's url never moves and it cannot work this out --
  // we say, and its nav binds to it.
  useEffect(() => {
    const view = (url || "").split("?")[0].split("/").filter(Boolean).pop() ?? ""
    window.plaat?.emit("SET_STATE", {
      key: `${APPID}.activeNav`,
      value: CONTRIBUTED.some((item) => item.view === view) ? view : null,
    })
  }, [url])

  useEffect(() => {
    // Sent whether or not a host is listening: the entrypoint holds these
    // until one connects, so there is nothing to coordinate here.
    window.plaat?.contribute(
      ...CONTRIBUTED.map((item, index) => ({
        id: item.view,
        type: "sidebarNav",
        extensionPointIds: ["app.navItems"],
        label: item.label,
        icon: item.icon,
        // A path, not a query: the host resolves active state by comparing
        // pathnames with startsWith, so a query could never match. Pressing it
        // reaches us as activate(); the path is for a deep link into the view,
        // which the host reports through navigate().
        href: `/${APPID}/${item.view}`,
        priority: (index + 1) * 10,
      })),
      {
        // A component cannot cross the channel, so this names one the host owns
        // and sends its props. `onPress` is an action name: the host supplies
        // the closure and fires it back at us.
        id: NEW_TASK,
        type: "customComponent",
        extensionPointIds: ["app.runtime.primary-action"],
        node: {
          component: "GtkButton",
          props: {
            onPress: NEW_TASK,
            accessibilityRole: "button",
            accessibilityLabel: "New task",
            className:
              "h-8 flex-row items-center gap-[7px] rounded-lg bg-primary pl-2.5 pr-3",
          },
          children: {
            children: [
              {
                component: "GtkImage",
                props: { name: "plus", size: 16, className: "text-primary-foreground" },
              },
              {
                component: "GtkLabel",
                props: {
                  children: "New task",
                  className: "text-[13.5px] font-semibold text-primary-foreground",
                },
              },
            ],
          },
        },
      },
    )
  }, [])

  useEffect(() => {
    const onActivate = (event: Event) => {
      const { id } = (event as CustomEvent<{ id: string }>).detail ?? {}
      // Where the header's own "Add task" goes, so both do the same thing.
      if (id === NEW_TASK) return router.visit(`${base}/items/new`)
      // A contributed entry: the route its own sidebar entry points at. The
      // press reaches us rather than routing the host, so this is the only
      // thing that moves the view.
      if (CONTRIBUTED.some((item) => item.view === id)) router.visit(`${base}/${id}`)
    }

    window.addEventListener("plaat:activate", onActivate)
    return () => window.removeEventListener("plaat:activate", onActivate)
  }, [base])

  return (
    <Shell name="Tasks" icon={CheckCheck} groups={GROUPS}>
      {children}
    </Shell>
  )
}
