"use client"

import { Workflow } from "lucide-react"
import type { ReactNode } from "react"

import { AppShell as Shell, type NavGroup } from "@/components/app-shell"

// One entry, because one route is built: the engine views are still to land.
const GROUPS: readonly NavGroup[] = [{ items: [{ href: "/", label: "Processes", icon: Workflow }] }]

export function AppShell({ children }: { children?: ReactNode }) {
  return (
    <Shell name="Operaton" icon={Workflow} groups={GROUPS}>
      {children}
    </Shell>
  )
}
