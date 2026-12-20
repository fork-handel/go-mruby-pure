"use client"

import { MessageSquare } from "lucide-react"
import type { ReactNode } from "react"

import { AppShell as Shell, type NavGroup } from "@/components/app-shell"

// One entry, because one route is built: the rest of app/(matrix) is still
// inventory. A nav entry goes in here as its route lands.
const GROUPS: readonly NavGroup[] = [{ items: [{ href: "/", label: "Rooms", icon: MessageSquare }] }]

export function AppShell({ children }: { children?: ReactNode }) {
  return (
    <Shell name="Matrix" icon={MessageSquare} groups={GROUPS}>
      {children}
    </Shell>
  )
}
