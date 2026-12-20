import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

import { type RailNavItem } from "./data"

interface NavMainProps {
  items: RailNavItem[]
  activeNav: string
  onNavChange: (id: string) => void
}

export function NavMain({ items, activeNav, onNavChange }: NavMainProps) {
  return (
    <SidebarGroup className="p-0">
      <SidebarGroupContent className="justify-center">
        <SidebarMenu className="items-center gap-0.5">
          {items.map((item) => (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                tooltip={{ children: item.label, hidden: false }}
                isActive={activeNav === item.id}
                onClick={() => onNavChange(item.id)}
                className="data-active:bg-foreground! data-active:text-background! hover:text-foreground size-8 justify-center"
              >
                {item.icon}
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}