"use client"

import { Link, usePage } from "@inertiajs/react"
import { useEffect, useState } from "react"
import type { ComponentType, ReactNode } from "react"

import { ModalHost } from "@/components/modal-host"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"

type Icon = ComponentType<{ className?: string }>

export type NavItem = { href: string; label: string; icon: Icon }
export type NavGroup = { label?: string; items: readonly NavItem[] }

type Shared = { base: string; url: string }

/**
 * Whether a host is rendering our chrome. The entrypoint sets the flag when it
 * pairs, which can be after this mounts, so the event is what re-renders.
 */
function useHosted() {
  const [hosted, setHosted] = useState(() => window.plaat?.hosted ?? false)

  useEffect(() => {
    const onHosted = () => setHosted(true)
    window.addEventListener("plaat:hosted", onHosted)
    return () => window.removeEventListener("plaat:hosted", onHosted)
  }, [])

  return hosted
}

function Nav({ items }: { items: readonly NavItem[] }) {
  const { base, url } = usePage<Shared>().props

  return (
    <SidebarMenu>
      {items.map(({ href, label, icon: Icon }) => (
        <SidebarMenuItem key={href}>
          <SidebarMenuButton isActive={(url || "/") === href} render={<Link href={`${base}${href}`} />}>
            <Icon className="size-4" />
            <span>{label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}

// Every app in this family wears the same shell: the icon-collapsible nav
// sidebar app/(tasks) spelled first, the inset the page renders into, the
// modal host render_modal renders into, and the toaster an operation reports
// to. `aside` is a second pane beside the nav for an app whose shell carries a
// list, `extra` is sidebar content below the nav groups.
export function AppShell({
  name,
  icon: Icon,
  groups,
  aside,
  extra,
  children,
}: {
  name: string
  icon: Icon
  groups: readonly NavGroup[]
  aside?: ReactNode
  extra?: ReactNode
  children?: ReactNode
}) {
  const { base } = usePage<Shared>().props
  const hosted = useHosted()

  return (
    <SidebarProvider className="h-screen">
      {hosted ? null : (
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton render={<Link href={`${base}/`} />}>
                <Icon className="size-4" />
                <span className="font-semibold">{name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          {groups.map((group, index) => (
            <SidebarGroup key={group.label ?? index}>
              {group.label ? <SidebarGroupLabel>{group.label}</SidebarGroupLabel> : null}
              <Nav items={group.items} />
            </SidebarGroup>
          ))}

          {extra}
        </SidebarContent>
      </Sidebar>
      )}

      {/* The second pane is ours only when nothing else is drawing one. */}
      {hosted ? null : aside}

      <SidebarInset className="min-w-0">
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      </SidebarInset>

      <ModalHost className="max-h-[85vh] overflow-y-auto sm:max-w-xl" />
      <Toaster />
    </SidebarProvider>
  )
}
