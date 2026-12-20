"use client"

import { Inbox, Mail } from "lucide-react"
import type { ReactNode } from "react"

import { AppShell as Shell, type NavGroup } from "@/components/app-shell"

// One entry, because there is no mailbox behind the others yet: the fleet runs
// no mail server.
const GROUPS: readonly NavGroup[] = [{ items: [{ href: "/", label: "Inbox", icon: Inbox }] }]

export function AppShell({ children }: { children?: ReactNode }) {
  return (
    <Shell name="Mail" icon={Mail} groups={GROUPS}>
      {children}
    </Shell>
  )
}
