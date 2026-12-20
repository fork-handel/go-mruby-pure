import { type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"

import { RAIL_FOOTER_ACTIONS, RAIL_NAV } from "./data"
import { Logo } from "./logo"
import { NavMain } from "./nav-main"

interface AppSidebarProps {
  activeNav: string
  onNavChange: (id: string) => void
  innerContent?: ReactNode
}

export function AppSidebar({
  activeNav,
  onNavChange,
  innerContent,
}: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon" className="top-0 bottom-0" variant="sidebar">
      <div className="flex h-full grow">
        <div className="bg-muted flex h-full flex-col md:grow">
          <SidebarHeader className="flex h-(--header-height) items-center justify-center border-b p-0">
            <Logo />
          </SidebarHeader>

          <SidebarContent className="flex-row px-2 py-2 md:flex-col">
            <NavMain
              items={RAIL_NAV}
              activeNav={activeNav}
              onNavChange={onNavChange}
            />
          </SidebarContent>

          <SidebarFooter className="items-center gap-2 px-2 py-2">
            <div className="flex flex-col items-center gap-1.5">
              {RAIL_FOOTER_ACTIONS.map((action) => (
                <Button
                  key={action.id}
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={action.label}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {action.icon}
                </Button>
              ))}
            </div>
          </SidebarFooter>
        </div>

        {innerContent && (
          <div className="border-border/60 flex flex-1 grow flex-col overflow-hidden border-l md:hidden">
            {innerContent}
          </div>
        )}
      </div>
    </Sidebar>
  )
}