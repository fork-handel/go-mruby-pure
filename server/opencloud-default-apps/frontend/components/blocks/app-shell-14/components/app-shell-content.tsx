"use client"

import { useState } from "react"

import { SidebarInset } from "@/components/ui/sidebar"

import { AppHeader } from "./app-header"
import { AppSidebar } from "./app-sidebar"
import { RAIL_NAV } from "./data"
import { InnerSidebar, InnerSidebarProvider } from "./inner-sidebar"
import { InnerSidebarContent } from "./inner-sidebar-content"
import { WorkspaceContent } from "./workspace-content"
import { WorkspaceToolbar } from "./workspace-toolbar"

/**
 * Mini rail workspace shell: icon rail -> nested menu -> toolbar views.
 * Header chrome is copied from reviewed app-shell mechanics and reskinned here.
 * Customize: swap navigation and workspace data in data.tsx first.
 */
export function AppShellContent() {
  const [activeNav, setActiveNav] = useState("auth")
  const [activeView, setActiveView] = useState("list")

  const activeLabel =
    RAIL_NAV.find((item) => item.id === activeNav)?.label ?? ""
  const innerContent = <InnerSidebarContent activeNav={activeNav} />

  return (
    <InnerSidebarProvider>
      <AppSidebar
        activeNav={activeNav}
        onNavChange={setActiveNav}
        innerContent={innerContent}
      />

      <SidebarInset className="bg-background overflow-hidden shadow-none">
        <AppHeader />

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
          <InnerSidebar label={activeLabel}>{innerContent}</InnerSidebar>

          <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <WorkspaceToolbar
              activeView={activeView}
              onViewChange={setActiveView}
            />
            <WorkspaceContent />
          </section>
        </div>
      </SidebarInset>
    </InnerSidebarProvider>
  )
}