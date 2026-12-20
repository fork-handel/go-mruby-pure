"use client"

import { Users } from "lucide-react"
import type { ReactNode } from "react"

import { AppShell as Shell, type NavGroup } from "@/components/app-shell"
import { ContactList } from "@/components/contacts/contact-list"
import { HostSidebar } from "@/components/contacts/host-sidebar"

// One entry, because one route is built: the rest of app/(contacts) is still
// inventory. A nav entry goes in here as its route lands.
const GROUPS: readonly NavGroup[] = [{ items: [{ href: "/", label: "All contacts", icon: Users }] }]

// Contacts' NavigationSplitView: the nav sidebar every app in this family
// wears, then the list pane beside it. The pane's width is upstream's --
// min-sidebar-width 260, max-sidebar-width 360.
export function AppShell({ children }: { children?: ReactNode }) {
  return (
    <Shell
      name="Contacts"
      icon={Users}
      groups={GROUPS}
      aside={
        <aside className="flex w-full min-w-0 shrink-0 border-r sm:w-[22rem]">
          <ContactList />
        </aside>
      }
    >
      {children}
      {/* The same pane, contributed to the host's sidebar slot as data. */}
      <HostSidebar />
    </Shell>
  )
}
