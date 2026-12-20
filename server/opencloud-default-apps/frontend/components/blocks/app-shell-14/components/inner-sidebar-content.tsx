import { useState } from "react"

import { ScrollArea } from "@/components/ui/scroll-area"

import { SECONDARY_NAV } from "./data"
import { InnerSidebarNav } from "./inner-sidebar-nav"

interface InnerSidebarContentProps {
  activeNav: string
}

export function InnerSidebarContent({ activeNav }: InnerSidebarContentProps) {
  const navData = SECONDARY_NAV[activeNav] ?? SECONDARY_NAV.dashboard
  const sections = navData.sections
  const allItems = sections.flatMap((section) => section.items)
  const [activeItem, setActiveItem] = useState(() => {
    const defaultActive = allItems.find((item) => item.isActive)
    return defaultActive?.id ?? allItems[0]?.id ?? ""
  })
  const currentActiveItem = allItems.find((item) => item.id === activeItem)
    ? activeItem
    : (allItems[0]?.id ?? activeItem)

  return (
    <div className="max-h-full min-h-0 grow">
      <ScrollArea className="h-full grow">
        <InnerSidebarNav
          sections={sections}
          activeItem={currentActiveItem}
          onItemChange={setActiveItem}
        />
      </ScrollArea>
    </div>
  )
}