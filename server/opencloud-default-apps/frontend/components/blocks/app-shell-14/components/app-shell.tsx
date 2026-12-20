import { type CSSProperties } from "react"

import { SidebarProvider } from "@/components/ui/sidebar"

import { AppShellContent } from "./app-shell-content"

export function AppShell() {
  return (
    <SidebarProvider
      className="h-screen [--header-height:48px] [--toolbar-height:48px]"
      style={
        {
          "--sidebar-width": "60px",
          "--sidebar-width-inner": "240px",
        } as CSSProperties
      }
    >
      <AppShellContent />
    </SidebarProvider>
  )
}