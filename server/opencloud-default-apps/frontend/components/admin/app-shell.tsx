"use client"

import { usePage } from "@inertiajs/react"
import type { CSSProperties, ReactNode } from "react"

import { cn } from "@/lib/utils"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"

import { AppHeader } from "./app-header"
import { AppSidebar } from "./app-sidebar"
import { ShellSlots, useShellSlotFilled } from "./slots"

export function AppShell({ children }: { children?: ReactNode }) {
  return (
    <ShellSlots>
      <Shell>{children}</Shell>
    </ShellSlots>
  )
}

function Shell({ children }: { children?: ReactNode }) {
  const list = usePage<{ sidebarList?: unknown }>().props.sidebarList
  const panel = useShellSlotFilled("sidebar") || !!list

  return (
    <SidebarProvider
      className={cn(
        "h-screen",
        "[--sidebar-accent:color-mix(in_oklab,var(--color-primary)_5%,transparent)]",
        "[--sidebar-accent-foreground:var(--color-primary)]"
      )}
      style={
        {
          "--sidebar-width": panel ? "440px" : "calc(var(--sidebar-width-icon) + 1px)",
          "--header-height": "50px",
        } as CSSProperties
      }
    >
      <AppSidebar panel={panel} />

      <SidebarInset>
        <AppHeader />

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  )
}
